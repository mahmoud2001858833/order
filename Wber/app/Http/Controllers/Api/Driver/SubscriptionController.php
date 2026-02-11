<?php

namespace App\Http\Controllers\Api\Driver;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\NetworkPaymentSession;
use App\Models\PaymentTransaction;
use App\Models\DriverSubscription;
use App\Models\Subscription;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use Stripe\Stripe;
use Stripe\Checkout\Session;
use Stripe\Webhook;
use Stripe\Exception\SignatureVerificationException;
use App\Services\Currency\CurrencyService;
use Illuminate\Support\Facades\DB;

class SubscriptionController extends Controller
{

    protected $currencyService;
    public function __construct(CurrencyService $currencyService)
    {
        $this->currencyService = $currencyService;
    }

public function activeSubscription()
{
    $driver = Auth::user();

    if (!$driver) {
        return response()->json([
            'message' => 'Not authenticated!',
        ], 401);
    }

    $driverProfile = $driver->driverProfile;

    if (!$driverProfile) {
        return response()->json([
            'message' => 'Driver profile not found!',
        ], 404);
    }

    $subscription = DriverSubscription::where('driver_id', $driverProfile->id)
        ->with('subscription')
        ->orderBy('start_date', 'desc')
        ->first();

    if (!$subscription) {
        return response()->json([
            'message' => 'No subscription found',
        ], 404);
    }

    return response()->json([
        'message' => 'Latest subscription found',
        'data' => [
            'subscription_type' => $subscription->subscription_type,
            'start_date' => $subscription->start_date,
            'end_date' => $subscription->end_date,
            'days_remaining' => $subscription->isActive() ? now()->diffInDays($subscription->end_date, false) : 0,
            'amount' => $this->currencyService->convertFromUSD($subscription->amount, 'JOD'),
            'status' => $subscription->status,
            'is_active' => $subscription->isActive(),
            'subscription_details' => $subscription->subscription
        ]
    ]);
}



    /**
     * Get ALL subscriptions for the driver
     */
    public function allSubscriptions()
    {
        $driver = Auth::user();

        if (!$driver || !$driver->driverProfile) {
            return response()->json([
                'message' => 'Driver profile not found!',
            ], 404);
        }

        $subscriptions = DriverSubscription::where('driver_id', $driver->driverProfile->id)
            ->with('subscription')
            ->orderBy('start_date', 'desc')
            ->get();

        return response()->json([
            'message' => 'All subscriptions fetched successfully',
            'data' => $subscriptions
        ]);
    }

    /**
     * Get all available subscription plans that drivers can subscribe to
     * Returns all subscription plans with their details
     */
    public function getAvailablePlans()
    {
        try {
            $subscriptions = Subscription::orderBy('amount', 'asc')->get();

            $plans = $subscriptions->map(function ($subscription) {
                return [
                    'id' => $subscription->id,
                    'type' => $subscription->type,
                    'amount' =>  number_format($this->currencyService->convertFromUSD($subscription->amount, 'JOD'), 2, '.', ''),
                    'duration_days' => $subscription->duration_days,
                    'duration_formatted' => $this->formatDuration($subscription->duration_days),
                    'created_at' => $subscription->created_at,
                    'updated_at' => $subscription->updated_at,
                ];
            });

            return response()->json([
                'message' => 'Available subscription plans fetched successfully',
                'data' => $plans,
                'count' => $plans->count()
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error fetching subscription plans: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Format duration days into a human-readable format
     */
    private function formatDuration($days)
    {
        if ($days >= 30) {
            $months = floor($days / 30);
            $remainingDays = $days % 30;
            if ($remainingDays > 0) {
                return "{$months} month(s) {$remainingDays} day(s)";
            }
            return "{$months} month(s)";
        }
        return "{$days} day(s)";
    }



    /**
     * Create Stripe checkout session for subscription payment
     * Supports React Native with custom success/cancel URLs
     */
    public function createCheckoutSession(Request $request)
    {
        try {
            $request->validate([
                'subscription_id' => 'required|exists:subscriptions,id',
            ]);

            $driver = Auth::user();
            if (!$driver) {
                return response()->json([
                    'message' => 'Not authenticated!',
                ], 401);
            }

            $driverProfile = $driver->driverProfile;
            if (!$driverProfile) {
                return response()->json([
                    'message' => 'Driver profile not found!',
                ], 404);
            }

            // Check if driver already has an active subscription
            $activeSubscription = DriverSubscription::where('driver_id', $driverProfile->id)
                ->where('status', 'Active')
                ->where('end_date', '>=', now())
                ->first();

            if ($activeSubscription) {
                return response()->json([
                    'success' => false,
                    'message' => 'You already have an active subscription. You cannot pay for a new subscription until your current one expires.',
                    'data' => [
                        'active_subscription' => [
                            'subscription_type' => "Monthly",
                            'end_date' => $activeSubscription->end_date,
                            'days_remaining' => $activeSubscription->days_remaining,
                        ]
                    ]
                ], 400);
            }

            $subscription = Subscription::findOrFail($request->subscription_id);

            // Get custom URLs for React Native (if provided) or use defaults
            $successUrl = $request->input('success_url', config('app.frontend_url', url('/')) . '/subscription/success');
            $cancelUrl = $request->input('cancel_url', config('app.frontend_url', url('/')) . '/subscription/cancel');

            // Validate Stripe secret key
            $stripeSecret = config('services.stripe.secret');

            if (!$stripeSecret) {
                return response()->json([
                    'success' => false,
                    'message' => 'Stripe secret key is not configured. Please set STRIPE_SECRET in your .env file.'
                ], 500);
            }

            // Check if it's a secret key (starts with sk_) not a restricted key (rk_)
            if (!str_starts_with($stripeSecret, 'sk_')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid Stripe key type. You are using a restricted key (rk_*). Please use a secret key (sk_test_* or sk_live_*) from your Stripe Dashboard. Restricted keys cannot create checkout sessions.',
                    'help' => 'Go to Stripe Dashboard → Developers → API keys → Reveal test/live key'
                ], 500);
            }

            Stripe::setApiKey($stripeSecret);

            $session = Session::create([
                'payment_method_types' => ['card'],
                'line_items' => [[
                        'price_data' => [
                            'currency' => 'usd',
                            'product_data' => [
                                'name' => $subscription->type . ' Subscription',
                                'description' => 'Subscription for ' . $this->formatDuration($subscription->duration_days),
                            ],
                            'unit_amount' => (int)($subscription->amount * 100), // Convert to cents
                        ],
                        'quantity' => 1,
                    ]],
                'mode' => 'payment',
                'success_url' => $successUrl . '?session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => $cancelUrl,
                'metadata' => [
                    'driver_id' => $driverProfile->id,
                    'subscription_id' => $subscription->id,
                    'user_id' => $driver->id,
                    'payment_type' => 'driver_subscription',
                ],
                'customer_email' => $driver->email,
            ]);

            // Create a generic network payment session record for tracking
            try {
                NetworkPaymentSession::create([
                    'order_ref' => $session->id,
                    'session_id' => $session->id,
                    'success_indicator' => null,
                    'status' => 'pending',
                    'amount' => $subscription->amount,
                    'currency' => 'USD',
                    'user_id' => $driver->id,
                    'metadata' => [
                        'payment_type' => 'driver_subscription',
                        'driver_id' => $driverProfile->id,
                        'subscription_id' => $subscription->id,
                        'subscription_name' => $subscription->type,
                    ],
                ]);
            } catch (\Exception $e) {
                Log::error('Failed to create NetworkPaymentSession for Stripe subscription: ' . $e->getMessage(), [
                    'session_id' => $session->id ?? null,
                    'driver_id' => $driver->id,
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Checkout session created successfully',
                'data' => [
                    'session_id' => $session->id,
                    'checkout_url' => $session->url,
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Stripe checkout session creation failed: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to create checkout session: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Success callback from Stripe (for React Native deep linking)
     * This is a CRITICAL fallback to ensure subscription is created even if webhook fails
     * Uses the same logic as webhook handler to ensure consistency
     */
    public function success(Request $request)
    {
        try {
            $request->validate([
                'session_id' => 'required|string',
            ]);

            $stripeSecret = config('services.stripe.secret');

            if (!$stripeSecret || !str_starts_with($stripeSecret, 'sk_')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid Stripe configuration. Please use a secret key (sk_test_* or sk_live_*) in your .env file.'
                ], 500);
            }

            Stripe::setApiKey($stripeSecret);

            $session = Session::retrieve($request->session_id);

            if ($session->payment_status == 'paid') {
                // Use the same method as webhook to ensure consistency
                $result = $this->processSubscriptionCreation($session, 'success_callback');

                if ($result['success']) {
                    return response()->json([
                        'success' => true,
                        'message' => $result['message'],
                        'data' => $result['data'] ?? null
                    ]);
                } else {
                    return response()->json([
                        'success' => false,
                        'message' => $result['message']
                    ], $result['status_code'] ?? 400);
                }
            }

            return response()->json([
                'success' => false,
                'message' => 'Payment not completed'
            ], 400);
        } catch (\Exception $e) {
            Log::error('Subscription success callback failed: ' . $e->getMessage(), [
                'session_id' => $request->session_id ?? null,
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Error processing subscription: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Explicit verify endpoint for mobile/web frontends.
     * Use this when webhook didn't fire – it will:
     *  - fetch the Stripe session by session_id
     *  - ensure payment_status is paid
     *  - ensure the session belongs to the authenticated driver
     *  - call the same subscription creation logic used by the webhook
     */
    public function verify(Request $request)
    {
        try {
            $request->validate([
                'session_id' => 'required|string',
            ]);

            $driver = Auth::user();
            if (!$driver) {
                return response()->json([
                    'success' => false,
                    'message' => 'Not authenticated!',
                ], 401);
            }

            $driverProfile = $driver->driverProfile;
            if (!$driverProfile) {
                return response()->json([
                    'success' => false,
                    'message' => 'Driver profile not found!',
                ], 404);
            }

            $stripeSecret = config('services.stripe.secret');

            if (!$stripeSecret || !str_starts_with($stripeSecret, 'sk_')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid Stripe configuration. Please use a secret key (sk_test_* or sk_live_*) in your .env file.'
                ], 500);
            }

            Stripe::setApiKey($stripeSecret);

            $session = Session::retrieve($request->session_id);

            // Extra safety: ensure this session actually belongs to the current driver
            $sessionDriverId = $session->metadata->driver_id ?? null;
            if (!$sessionDriverId || (int) $sessionDriverId !== (int) $driverProfile->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'This payment session does not belong to the authenticated driver.',
                ], 403);
            }

            if ($session->payment_status == 'paid') {
                // Reuse same method as webhook/success callback
                $result = $this->processSubscriptionCreation($session, 'verify_api');

                if ($result['success']) {
                    return response()->json([
                        'success' => true,
                        'message' => $result['message'],
                        'data' => $result['data'] ?? null,
                    ]);
                }

                return response()->json([
                    'success' => false,
                    'message' => $result['message'],
                ], $result['status_code'] ?? 400);
            }

            return response()->json([
                'success' => false,
                'message' => 'Payment not completed',
            ], 400);
        } catch (\Exception $e) {
            Log::error('Subscription verify callback failed: ' . $e->getMessage(), [
                'session_id' => $request->session_id ?? null,
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Error verifying subscription: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Handle Stripe webhook events
     * This is the primary method for handling payment confirmations
     */
    public function handleWebhook(Request $request)
    {
        $payload = $request->getContent();
        $sigHeader = $request->header('Stripe-Signature');
        $endpointSecret = config('services.stripe.webhook_secret');

        if (!$endpointSecret) {
            Log::error('Stripe webhook secret is not configured');
            return response()->json(['error' => 'Webhook secret not configured'], 500);
        }

        try {
            $event = Webhook::constructEvent($payload, $sigHeader, $endpointSecret);
        } catch (\UnexpectedValueException $e) {
            Log::error('Invalid payload in Stripe webhook: ' . $e->getMessage());
            return response()->json(['error' => 'Invalid payload'], 400);
        } catch (SignatureVerificationException $e) {
            Log::error('Invalid signature in Stripe webhook: ' . $e->getMessage());
            return response()->json(['error' => 'Invalid signature'], 400);
        }

        // Handle the event
        switch ($event->type) {
            case 'checkout.session.completed':
                $session = $event->data->object;
                $this->handleCheckoutSessionCompleted($session);
                break;

            case 'payment_intent.succeeded':
                $paymentIntent = $event->data->object;
                $this->handlePaymentIntentSucceeded($paymentIntent);
                break;

            case 'payment_intent.payment_failed':
                $paymentIntent = $event->data->object;
                $this->handlePaymentIntentFailed($paymentIntent);
                break;

            default:
                Log::info('Unhandled Stripe event type: ' . $event->type);
        }

        return response()->json(['received' => true]);
    }

    /**
     * Handle successful checkout session completion
     * Uses shared method to ensure consistency
     */
    private function handleCheckoutSessionCompleted($session)
    {
        try {
            if ($session->payment_status !== 'paid') {
                Log::info('Checkout session not paid: ' . $session->id);
                return;
            }

            $result = $this->processSubscriptionCreation($session, 'webhook');

            if ($result['success']) {
                Log::info('Subscription created via webhook: ' . ($result['data']->id ?? 'unknown'));
            } else {
                Log::error('Failed to create subscription via webhook: ' . $result['message']);
            }

        } catch (\Exception $e) {
            Log::error('Error handling checkout session completed: ' . $e->getMessage(), [
                'session_id' => $session->id ?? null,
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    /**
     * Shared method to process subscription creation
     * Used by both webhook and success callback to ensure consistency
     * This ensures subscription is ALWAYS created if payment is successful
     *
     * BEST PRACTICE: Uses database transactions and idempotency checks
     * to prevent duplicates even in race conditions
     *
     * @param object $session Stripe session object
     * @param string $source Source of the call ('webhook', 'success_callback', or 'payment_intent')
     * @return array Result array with success status, message, and data
     */
    private function processSubscriptionCreation($session, string $source = 'webhook'): array
    {
        // Use database transaction to ensure atomicity
        return DB::transaction(function () use ($session, $source) {
            try {
                if ($session->payment_status !== 'paid') {
                    return [
                        'success' => false,
                        'message' => 'Payment status is not paid',
                        'status_code' => 400
                    ];
                }

                $driverId = $session->metadata->driver_id ?? null;
                $subscriptionId = $session->metadata->subscription_id ?? null;
                $sessionId = $session->id ?? null;

                if (!$driverId || !$subscriptionId || !$sessionId) {
                    Log::error("Missing metadata in Stripe session ({$source}): " . ($sessionId ?? 'unknown'));
                    return [
                        'success' => false,
                        'message' => 'Invalid session data - missing driver_id, subscription_id, or session_id',
                        'status_code' => 400
                    ];
                }

                $subscription = Subscription::findOrFail($subscriptionId);

                // IDEMPOTENCY CHECK: Use lockForUpdate to prevent race conditions
                // This ensures only ONE subscription is created per session, even if called simultaneously
                $existingSubscription = DriverSubscription::where('stripe_session_id', $sessionId)
                    ->lockForUpdate() // Lock row to prevent concurrent access
                    ->first();

                if ($existingSubscription) {
                    Log::info("Subscription already exists for session ({$source}): " . $sessionId, [
                        'subscription_id' => $existingSubscription->id,
                        'driver_id' => $driverId
                    ]);

                    // Update subscription_type if it doesn't match the current subscription type
                    if ($existingSubscription->subscription_type != "Monthly") {
                        $existingSubscription->update(['subscription_type' => "Monthly"]);
                        $existingSubscription->refresh(); // Refresh to get updated data
                    }

                    return [
                        'success' => true,
                        'message' => 'Subscription already activated',
                        'data' => $existingSubscription->load('subscription')
                    ];
                }
                $startDate = Carbon::today();
                $endDate = $startDate->copy()->addDays($subscription->duration_days);

                // Deactivate any existing active subscriptions for this driver
                DriverSubscription::where('driver_id', $driverId)
                    ->where('status', 'Active')
                    ->where('end_date', '>=', $startDate)
                    ->update(['status' => 'Expired']);

                // Create new subscription with try-catch for duplicate key errors
                try {
                    $driverSubscription = DriverSubscription::create([
                        'driver_id' => $driverId,
                        'subscription_id' => $subscriptionId,
                        'subscription_type' => "Monthly", // Assuming all subscriptions are monthly
                        'start_date' => $startDate,
                        'end_date' => $endDate,
                        'amount' => $subscription->amount,
                        'status' => 'Active',
                        'stripe_session_id' => $sessionId, // This should be unique
                        'stripe_payment_intent_id' => $session->payment_intent ?? null,
                        'stripe_customer_id' => $session->customer ?? null,
                    ]);
                } catch (\Illuminate\Database\QueryException $e) {
                    // Handle duplicate key error (if unique constraint exists)
                    if ($e->getCode() == 23000 || str_contains($e->getMessage(), 'Duplicate entry')) {
                        Log::warning("Duplicate subscription attempt detected ({$source}): " . $sessionId);

                        // Try to fetch the existing subscription
                        $existingSubscription = DriverSubscription::where('stripe_session_id', $sessionId)->first();

                        if ($existingSubscription) {
                            return [
                                'success' => true,
                                'message' => 'Subscription already activated (duplicate prevented)',
                                'data' => $existingSubscription->load('subscription')
                            ];
                        }
                    }

                    // Re-throw if it's not a duplicate error
                    throw $e;
                }

                // Record payment details in generic payment tables
                try {
                    // Get user_id from driver profile
                    $driverProfile = \App\Models\DriverProfile::find($driverId);
                    $userId = $driverProfile->user_id ?? null;

                    if ($userId) {
                        $this->recordStripePaymentForSubscription($session, $subscription, $userId);
                    } else {
                        Log::warning("Could not find user_id for driver_id ({$source}): " . $driverId);
                    }
                } catch (\Exception $e) {
                    Log::error("Failed to record Stripe payment for subscription ({$source}): " . $e->getMessage(), [
                        'session_id' => $sessionId,
                        'driver_id' => $driverId,
                    ]);
                    // Don't fail the whole process if payment recording fails
                }

                Log::info("Subscription created successfully via {$source}: " . $driverSubscription->id, [
                    'session_id' => $sessionId,
                    'driver_id' => $driverId,
                    'subscription_id' => $subscriptionId
                ]);

                // You can add notification/email sending here
                // event(new SubscriptionActivated($driverSubscription));

                return [
                    'success' => true,
                    'message' => 'Subscription activated successfully',
                    'data' => $driverSubscription->load('subscription')
                ];

            } catch (\Exception $e) {
                Log::error("Error processing subscription creation ({$source}): " . $e->getMessage(), [
                    'session_id' => $session->id ?? null,
                    'trace' => $e->getTraceAsString()
                ]);

                // Transaction will automatically rollback on exception
                return [
                    'success' => false,
                    'message' => 'Error creating subscription: ' . $e->getMessage(),
                    'status_code' => 500
                ];
            }
        });
    }

    /**
     * Handle successful payment intent
     * This is an additional safeguard - tries to create subscription if checkout.session.completed was missed
     */
    private function handlePaymentIntentSucceeded($paymentIntent)
    {
        Log::info('Payment intent succeeded: ' . $paymentIntent->id);

        // Try to find the checkout session associated with this payment intent
        try {
            $stripeSecret = config('services.stripe.secret');
            if ($stripeSecret && str_starts_with($stripeSecret, 'sk_')) {
                Stripe::setApiKey($stripeSecret);

                // Search for checkout sessions with this payment intent
                $sessions = Session::all([
                    'payment_intent' => $paymentIntent->id,
                    'limit' => 1
                ]);

                if (!empty($sessions->data)) {
                    $session = $sessions->data[0];

                    // Check if this is a subscription payment
                    if (isset($session->metadata->payment_type) &&
                        $session->metadata->payment_type === 'driver_subscription') {

                        // Check if subscription already exists
                        $existingSubscription = DriverSubscription::where('stripe_session_id', $session->id)->first();

                        if (!$existingSubscription && $session->payment_status === 'paid') {
                            Log::info('Payment intent succeeded but subscription not found, attempting to create via payment_intent handler');
                            $result = $this->processSubscriptionCreation($session, 'payment_intent');

                            if ($result['success']) {
                                Log::info('Subscription created via payment_intent handler: ' . ($result['data']->id ?? 'unknown'));
                            }
                        }
                    }
                }
            }
        } catch (\Exception $e) {
            Log::error('Error in handlePaymentIntentSucceeded: ' . $e->getMessage());
        }
    }

    /**
     * Handle failed payment intent
     */
    private function handlePaymentIntentFailed($paymentIntent)
    {
        Log::warning('Payment intent failed: ' . $paymentIntent->id);
        // You can update subscription status or send notifications here
    }

    /**
     * Create / update NetworkPaymentSession and PaymentTransaction
     * for a successful Stripe subscription payment.
     *
     * This does NOT change subscription logic, it only mirrors data
     * into the generic payment tables used elsewhere in the system.
     */
    private function recordStripePaymentForSubscription($session, Subscription $subscription, int $driverUserId): void
    {
        // Try to find an existing session created at checkout time
        $networkSession = NetworkPaymentSession::where('session_id', $session->id)->first();

        if (!$networkSession) {
            $networkSession = NetworkPaymentSession::create([
                'order_ref' => $session->id,
                'session_id' => $session->id,
                'success_indicator' => null,
                'status' => 'pending',
                'amount' => $subscription->amount,
                'currency' => 'USD',
                'user_id' => $driverUserId,
                'metadata' => [
                    'payment_type' => 'driver_subscription',
                    'subscription_id' => $subscription->id,
                    'subscription_name' => $subscription->type,
                ],
            ]);
        }

        if ($networkSession->status !== 'paid') {
            $networkSession->status = 'paid';
            $networkSession->save();
        }

        // Avoid duplicate transactions for the same network session
        $existingTransaction = PaymentTransaction::where('network_payment_session_id', $networkSession->id)->first();

        if ($existingTransaction) {
            return;
        }

        PaymentTransaction::create([
            'invoice_id' => null,
            'user_id' => $networkSession->user_id,
            'payment_gateway_id' => config('services.stripe.gateway_id'),
            'amount' => $networkSession->amount,
            'status' => 'success',
            'transaction_reference' => $session->payment_intent ?? $session->id,
            'response_data' => method_exists($session, 'toArray') ? $session->toArray() : [],
            'network_payment_session_id' => $networkSession->id,
        ]);
    }


}
