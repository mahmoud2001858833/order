<?php

namespace App\Http\Controllers\Api\User\Trip;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Trip;
use App\Models\NetworkPaymentSession;
use App\Models\PaymentTransaction;
use App\Models\Invoice;
use App\Models\Currency;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Stripe\Stripe;
use Stripe\Checkout\Session;
use Stripe\Webhook;
use Stripe\Exception\SignatureVerificationException;
use App\Services\Currency\CurrencyService;
use App\Services\Trip\DriverService;
use App\Services\Firebase\FirebaseInstantNotificationService;
use App\Models\Wallet;

class TripPaymentController extends Controller
{
    protected $currencyService;
    protected $driverService;
    protected $firebaseNotificationService;

    public function __construct(
        CurrencyService $currencyService,
        DriverService $driverService,
        FirebaseInstantNotificationService $firebaseNotificationService
    ) {
        $this->currencyService = $currencyService;
        $this->driverService = $driverService;
        $this->firebaseNotificationService = $firebaseNotificationService;
    }

    /**
     * Create Stripe checkout session for trip payment (internal helper)
     * Can be called directly with trip and user objects
     */
    public function createCheckoutSessionForTrip(Trip $trip, $user = null, $successUrl = null, $cancelUrl = null)
    {
        try {
            $user = $user ?? Auth::user();
            if (!$user) {
                return ['success' => false, 'message' => 'User not found'];
            }

            // Verify trip belongs to user
            if ($trip->user_id !== $user->id) {
                return ['success' => false, 'message' => 'Unauthorized access to this trip.'];
            }

            // Verify trip needs payment
            if ($trip->payment_method !== 'card') {
                return ['success' => false, 'message' => 'This trip does not require card payment.'];
            }

            if ($trip->payment_status === 'paid') {
                return ['success' => false, 'message' => 'Trip is already paid.'];
            }

            // Get custom URLs or use defaults
            $successUrl = $successUrl ?? config('app.frontend_url', url('/')) . '/trip/payment/success';
            $cancelUrl = $cancelUrl ?? config('app.frontend_url', url('/')) . '/trip/payment/cancel';

            // Validate Stripe secret key
            $stripeSecret = config('services.stripe.secret');

            if (!$stripeSecret) {
                return ['success' => false, 'message' => 'Stripe secret key is not configured.'];
            }

            if (!str_starts_with($stripeSecret, 'sk_')) {
                return ['success' => false, 'message' => 'Invalid Stripe key type.'];
            }

            Stripe::setApiKey($stripeSecret);

            // Convert amount to USD if needed
            $amountUSD = $this->currencyService->convertToUSD($trip->estimated_fare, $user->country->code ?? 'USD');

            $session = Session::create([
                'payment_method_types' => ['card'],
                'line_items' => [[
                    'price_data' => [
                        'currency' => 'usd',
                        'product_data' => [
                            'name' => 'Trip Payment',
                            'description' => 'Trip from ' . ($trip->pickup_name ?? 'Pickup') . ' to ' . ($trip->dropoff_name ?? 'Dropoff'),
                        ],
                        'unit_amount' => (int)($amountUSD * 100), // Convert to cents
                    ],
                    'quantity' => 1,
                ]],
                'mode' => 'payment',
                'success_url' => $successUrl . '?session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => $cancelUrl,
                'metadata' => [
                    'trip_id' => $trip->id,
                    'user_id' => $user->id,
                    'payment_type' => 'trip',
                    'amount' => $trip->estimated_fare,
                ],
                'customer_email' => $user->email,
            ]);

            // Create NetworkPaymentSession record for tracking
            try {
                NetworkPaymentSession::create([
                    'order_ref' => $session->id,
                    'session_id' => $session->id,
                    'success_indicator' => null,
                    'status' => 'pending',
                    'amount' => $amountUSD,
                    'currency' => 'USD',
                    'user_id' => $user->id,
                    'metadata' => [
                        'payment_type' => 'trip',
                        'trip_id' => $trip->id,
                        'original_amount' => $trip->estimated_fare,
                        'currency_code' => $user->country->code ?? 'USD',
                    ],
                ]);
            } catch (\Exception $e) {
                Log::error('Failed to create NetworkPaymentSession for Stripe trip payment: ' . $e->getMessage(), [
                    'session_id' => $session->id ?? null,
                    'trip_id' => $trip->id,
                ]);
            }

            return [
                'success' => true,
                'data' => [
                    'session_id' => $session->id,
                    'checkout_url' => $session->url,
                ]
            ];
        } catch (\Exception $e) {
            Log::error('Stripe trip checkout session creation failed: ' . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to create checkout session: ' . $e->getMessage()];
        }
    }

    /**
     * Create Stripe checkout session for trip payment (API endpoint)
     */
    public function createCheckoutSession(Request $request)
    {
        try {
            $request->validate([
                'trip_id' => 'required|exists:trips,id',
            ]);

            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Not authenticated!',
                ], 401);
            }

            $trip = Trip::with('user')->findOrFail($request->trip_id);

            // Verify trip belongs to user
            if ($trip->user_id !== $user->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthorized access to this trip.',
                ], 403);
            }

            // Verify trip needs payment
            if ($trip->payment_method !== 'card') {
                return response()->json([
                    'success' => false,
                    'message' => 'This trip does not require card payment.',
                ], 400);
            }

            if ($trip->payment_status === 'paid') {
                return response()->json([
                    'success' => false,
                    'message' => 'Trip is already paid.',
                ], 400);
            }

            // Get custom URLs for React Native (if provided) or use defaults
            $successUrl = $request->input('success_url', config('app.frontend_url', url('/')) . '/trip/payment/success');
            $cancelUrl = $request->input('cancel_url', config('app.frontend_url', url('/')) . '/trip/payment/cancel');

            // Validate Stripe secret key
            $stripeSecret = config('services.stripe.secret');

            if (!$stripeSecret) {
                return response()->json([
                    'success' => false,
                    'message' => 'Stripe secret key is not configured. Please set STRIPE_SECRET in your .env file.'
                ], 500);
            }

            if (!str_starts_with($stripeSecret, 'sk_')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid Stripe key type. Please use a secret key (sk_test_* or sk_live_*) from your Stripe Dashboard.',
                ], 500);
            }

            Stripe::setApiKey($stripeSecret);

            // Convert amount to USD if needed (assuming trip amount is in user's currency)
            $amountUSD = $this->currencyService->convertToUSD($trip->estimated_fare, $user->country->code ?? 'USD');

            $session = Session::create([
                'payment_method_types' => ['card'],
                'line_items' => [[
                    'price_data' => [
                        'currency' => 'usd',
                        'product_data' => [
                            'name' => 'Trip Payment',
                            'description' => 'Trip from ' . ($trip->pickup_name ?? 'Pickup') . ' to ' . ($trip->dropoff_name ?? 'Dropoff'),
                        ],
                        'unit_amount' => (int)($amountUSD * 100), // Convert to cents
                    ],
                    'quantity' => 1,
                ]],
                'mode' => 'payment',
                'success_url' => $successUrl . '?session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => $cancelUrl,
                'metadata' => [
                    'trip_id' => $trip->id,
                    'user_id' => $user->id,
                    'payment_type' => 'trip',
                    'amount' => $trip->estimated_fare,
                ],
                'customer_email' => $user->email,
            ]);

            // Create NetworkPaymentSession record for tracking
            try {
                NetworkPaymentSession::create([
                    'order_ref' => $session->id,
                    'session_id' => $session->id,
                    'success_indicator' => null,
                    'status' => 'pending',
                    'amount' => $amountUSD,
                    'currency' => 'USD',
                    'user_id' => $user->id,
                    'metadata' => [
                        'payment_type' => 'trip',
                        'trip_id' => $trip->id,
                        'original_amount' => $trip->estimated_fare,
                        'currency_code' => $user->country->code ?? 'USD',
                    ],
                ]);
            } catch (\Exception $e) {
                Log::error('Failed to create NetworkPaymentSession for Stripe trip payment: ' . $e->getMessage(), [
                    'session_id' => $session->id ?? null,
                    'trip_id' => $trip->id,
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
            Log::error('Stripe trip checkout session creation failed: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to create checkout session: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Success callback from Stripe (for React Native deep linking)
     * Note: This is a fallback. The webhook should be the primary handler.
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
                    'message' => 'Invalid Stripe configuration.'
                ], 500);
            }

            Stripe::setApiKey($stripeSecret);

            $session = Session::retrieve($request->session_id);

            if ($session->payment_status == 'paid') {
                $tripId = $session->metadata->trip_id ?? null;

                if (!$tripId) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Invalid session data'
                    ], 400);
                }

                $trip = Trip::findOrFail($tripId);

                // Verify trip belongs to authenticated user
                if ($trip->user_id !== Auth::id()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Unauthorized access to this trip.'
                    ], 403);
                }

                // Check if trip is already paid (webhook might have processed it)
                if ($trip->payment_status === 'paid') {
                    return response()->json([
                        'success' => true,
                        'message' => 'Trip payment already processed',
                        'data' => [
                            'trip_id' => $trip->id,
                            'payment_status' => $trip->payment_status,
                        ]
                    ]);
                }

                // Process payment
                $this->processTripPayment($session, $trip);

                // Reload trip to get fresh data
                $trip->refresh();

                return response()->json([
                    'success' => true,
                    'message' => 'Trip payment processed successfully. Drivers have been notified.',
                    'data' => [
                        'trip_id' => $trip->id,
                        'payment_status' => $trip->payment_status,
                    ]
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Payment not completed'
            ], 400);
        } catch (\Exception $e) {
            Log::error('Trip payment success callback failed: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error processing trip payment: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Handle Stripe webhook events for trip payments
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
     */
    private function handleCheckoutSessionCompleted($session)
    {
        try {
            if ($session->payment_status !== 'paid') {
                Log::info('Checkout session not paid: ' . $session->id);
                return;
            }

            $tripId = $session->metadata->trip_id ?? null;

            if (!$tripId) {
                Log::error('Missing trip_id in Stripe session metadata: ' . $session->id);
                return;
            }

            $trip = Trip::find($tripId);

            if (!$trip) {
                Log::error('Trip not found for Stripe session: ' . $session->id . ', trip_id: ' . $tripId);
                return;
            }

            // Check if trip is already paid
            if ($trip->payment_status === 'paid') {
                Log::info('Trip already paid: ' . $tripId);
                return;
            }

            // Process payment
            $this->processTripPayment($session, $trip);

            Log::info('Trip payment processed via webhook: ' . $tripId);

        } catch (\Exception $e) {
            Log::error('Error handling trip checkout session completed: ' . $e->getMessage());
        }
    }

    /**
     * Process trip payment (common method for webhook and success callback)
     */
    private function processTripPayment($session, Trip $trip)
    {
        try {
            $user = $trip->user;

            // Update NetworkPaymentSession
            $networkPayment = NetworkPaymentSession::where('session_id', $session->id)->first();
            if ($networkPayment) {
                $networkPayment->update([
                    'status' => 'paid',
                ]);
            } else {
                // Create if doesn't exist (shouldn't happen, but safety check)
                $amountUSD = $this->currencyService->convertToUSD($trip->estimated_fare, $user->country->code ?? 'USD');
                $networkPayment = NetworkPaymentSession::create([
                    'order_ref' => $session->id,
                    'session_id' => $session->id,
                    'success_indicator' => null,
                    'status' => 'paid',
                    'amount' => $amountUSD,
                    'currency' => 'USD',
                    'user_id' => $user->id,
                    'metadata' => [
                        'payment_type' => 'trip',
                        'trip_id' => $trip->id,
                    ],
                ]);
            }

            // Get or create currency
            $currencyId = Currency::where('code', 'USD')->value('id');
            if (!$currencyId) {
                $currencyId = Currency::first()->id ?? 1; // Fallback
            }

            // Create Invoice
            $invoice = Invoice::create([
                'user_id' => $user->id,
                'trip_id' => $trip->id,
                'currency_id' => $currencyId,
                'amount' => $this->currencyService->convertToUSD($trip->estimated_fare, $user->country->code ?? 'USD'),
                'status' => 'paid',
                'payment_gateway_id' => config('services.stripe.gateway_id', 2), // Assuming 2 is Stripe gateway ID
                'paid_at' => now(),
            ]);

            // Create PaymentTransaction
            $paymentTransaction = PaymentTransaction::create([
                'invoice_id' => $invoice->id,
                'user_id' => $user->id,
                'payment_gateway_id' => config('services.stripe.gateway_id', 2),
                'amount' => $this->currencyService->convertToUSD($trip->estimated_fare, $user->country->code ?? 'USD'),
                'status' => 'success',
                'transaction_reference' => $session->payment_intent ?? $session->id,
                'response_data' => [
                    'stripe_session_id' => $session->id,
                    'stripe_payment_intent_id' => $session->payment_intent ?? null,
                    'stripe_customer_id' => $session->customer ?? null,
                    'metadata' => (array)$session->metadata,
                ],
                'network_payment_session_id' => $networkPayment->id,
            ]);

            // Update trip payment status
            $trip->payment_status = 'paid';
            $trip->save();

            Log::info('Trip payment processed successfully', [
                'trip_id' => $trip->id,
                'payment_transaction_id' => $paymentTransaction->id,
                'invoice_id' => $invoice->id,
            ]);

            // Send notifications to nearby drivers AFTER payment is confirmed
            $this->sendDriverNotificationsAfterPayment($trip);

        } catch (\Exception $e) {
            Log::error('Error processing trip payment: ' . $e->getMessage(), [
                'trip_id' => $trip->id ?? null,
                'session_id' => $session->id ?? null,
            ]);
            throw $e;
        }
    }

    /**
     * Handle successful payment intent
     */
    private function handlePaymentIntentSucceeded($paymentIntent)
    {
        Log::info('Payment intent succeeded for trip: ' . $paymentIntent->id);
        // Additional logic if needed
    }

    /**
     * Handle failed payment intent
     */
    private function handlePaymentIntentFailed($paymentIntent)
    {
        Log::warning('Payment intent failed for trip: ' . $paymentIntent->id);
        // You can update trip status or send notifications here
    }

    /**
     * Send notifications to nearby drivers after payment is confirmed
     */
    private function sendDriverNotificationsAfterPayment(Trip $trip)
    {
        try {
            // Only send notifications if trip is still pending (not accepted yet)
            if ($trip->status !== 'pending') {
                Log::info('Trip is not pending, skipping driver notifications. Trip status: ' . $trip->status);
                return;
            }

            // Get trip details needed for finding drivers
            $startLat = $trip->pickup_lat;
            $startLong = $trip->pickup_lng;
            $vehicleTypeId = $trip->vehicle_type_id;

            if (!$startLat || !$startLong || !$vehicleTypeId) {
                Log::warning('Trip missing location or vehicle type, cannot send driver notifications', [
                    'trip_id' => $trip->id
                ]);
                return;
            }

            // Get nearby drivers
            $nearbyDrivers = $this->driverService->getNearbyDrivers(
                $startLat,
                $startLong,
                $vehicleTypeId
            );

            if (empty($nearbyDrivers)) {
                Log::info('No nearby drivers found for trip: ' . $trip->id);
                return;
            }

            // Filter drivers with sufficient wallet balance
            $filteredDrivers = $this->filterDriversByWalletBalance(
                $nearbyDrivers,
                $vehicleTypeId,
                $trip->estimated_fare
            );

            if (empty($filteredDrivers)) {
                Log::info('No available drivers after wallet balance filter for trip: ' . $trip->id);
                return;
            }

            // Load user for notifications
            $user = $trip->user;
            if (!$user) {
                Log::error('User not found for trip: ' . $trip->id);
                return;
            }

            // Send notifications to drivers
            foreach ($filteredDrivers as $driver) {
                try {
                    Log::info("Sending Firebase notification to driver: " . $driver['driver_id'] . " for trip: " . $trip->id);
                    $this->firebaseNotificationService->sendTripRequestToDriver($driver['driver_id'], $trip, $user);
                } catch (\Exception $e) {
                    Log::error("Error sending Firebase notification to driver: " . $e->getMessage());
                }
            }

            Log::info('Driver notifications sent after payment confirmation', [
                'trip_id' => $trip->id,
                'drivers_count' => count($filteredDrivers)
            ]);

        } catch (\Exception $e) {
            Log::error('Error sending driver notifications after payment: ' . $e->getMessage(), [
                'trip_id' => $trip->id ?? null
            ]);
        }
    }

    /**
     * Filter drivers by wallet balance (same logic as TripController)
     */
    private function filterDriversByWalletBalance($drivers, $vehicleTypeId, $estimatedFare)
    {
        try {
            $filteredDrivers = [];

            foreach ($drivers as $driver) {
                $wallet = Wallet::where('user_id', $driver['driver_id'])->first();

                // Include driver if wallet exists and balance > 0
                if ($wallet && $wallet->balance > 0) {
                    $filteredDrivers[] = $driver;
                }
            }

            return $filteredDrivers;

        } catch (\Exception $e) {
            Log::error("Error filtering drivers by wallet balance: " . $e->getMessage());
            return [];
        }
    }
}

