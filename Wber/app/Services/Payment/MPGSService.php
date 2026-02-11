<?php

namespace App\Services\Payment;

use App\Models\NetworkPaymentSession;
use App\Models\PaymentTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\User;
use App\Models\Trip;
use App\Models\Invoice;
use App\Models\WalletTransaction;
use App\Models\Country;
use App\Models\Currency;
use App\Services\Currency\CurrencyService;
use App\Services\Firebase\FirebaseInstantNotificationService;

class MPGSService
{
    protected $merchantId;
    protected $apiUsername;
    protected $apiPassword;
    protected $baseUrl;
    protected $currencyService;
    protected $firebaseService;

    public function __construct(CurrencyService $currencyService, FirebaseInstantNotificationService $firebaseService)
    {
        $this->merchantId  = config('services.mpgs.merchant_id');
        $this->apiUsername = config('services.mpgs.api_username');
        $this->apiPassword = config('services.mpgs.api_password');
        $this->baseUrl     = rtrim(config('services.mpgs.base_url'), '/') . '/';
        $this->currencyService = $currencyService;
        $this->firebaseService = $firebaseService;
    }

    public function createCheckoutSession(
            int $userId, 
            float $amount,
            string $currency = 'JOD',
            string $orderId = null,
            string $returnUrl,
            array $metadata = ['payment_type' => 'wallet']

        ): array {

        $orderId = $orderId ?? uniqid('order_');
        $returnUrlWithSession = $returnUrl . '?orderRef=' . $orderId;
        $url = "{$this->baseUrl}merchant/{$this->merchantId}/session";

        $payload = [
            'apiOperation' => 'INITIATE_CHECKOUT',
            'checkoutMode' => 'WEBSITE',
            'order' => [
                'amount'      => number_format($amount, 2, '.', ''),
                'currency'    => $currency,
                'id'          => $orderId,
                'reference'   => $orderId,
                'description' => "Order #$orderId",
            ],
            'interaction' => [
                'operation' => 'PURCHASE',
                'returnUrl' => $returnUrlWithSession,
                'merchant' => [
                    'name' => 'LAND 5',
                    'url'  => 'https://ayoub.dev2.prodevr.com/',
                ],
            ],
        ];

        $response = Http::withBasicAuth($this->apiUsername, $this->apiPassword) 
            ->acceptJson()
            ->post($url, $payload);

        if (!$response->successful()) {
            Log::error('MPGS INITIATE_CHECKOUT failed', [
                'payload' => $payload,
                'response' => $response->body(),
            ]);
            throw new \Exception('Failed to create checkout session: ' . $response->body());
        }


        $body = $response->json();

        Log::info('MPGS INITIATE_CHECKOUT response', ['response' => $body]);
        $data = [
            'session_id'       => $body['session']['id'] ?? null,
            'order_id'         => $orderId,
            'successIndicator' => $body['successIndicator'] ?? null,
            'amount'           => $payload['order']['amount'],
            'currency'         => $payload['order']['currency'],
            'merchant_id'      => $this->merchantId,
            'return_url'       => $returnUrl,
        ];

        $session = NetworkPaymentSession::create([
                "session_id" => $data["session_id"],
                "order_ref" => $data["order_id"],
                "success_indicator" => $data["successIndicator"],
                "amount" => $data["amount"],
                "currency" => $data["currency"],
                'user_id'           => $userId, 
                'status'            => 'pending',
                'metadata'          => $metadata,
            ]);
        

        return $data;
    }


    public function verifySuccess(string $orderRef, string $returnedIndicator = null): array
    {
        return DB::transaction(function () use ($orderRef, $returnedIndicator) {
            $payment = NetworkPaymentSession::where('order_ref', $orderRef)
                ->lockForUpdate()
                ->first();

            if (!$payment) {
                Log::error('Payment verification: session not found', ['orderRef' => $orderRef]);
                return [false, null, null, 'SESSION_NOT_FOUND'];
            }

            // If payment is already paid, return success
            if ($payment->status === 'paid') {
                Log::info('Payment already marked as paid', ['orderRef' => $orderRef]);
                return [true, "paid", $payment, 'ALREADY_PAID'];
            }

            $oldStatus = $payment->status;
            
            // 1. First check the simple success indicator (fastest check)
            if ($returnedIndicator && $payment->success_indicator === $returnedIndicator) {
                Log::info('Payment verified via success indicator', ['orderRef' => $orderRef]);
                $payment->update(['status' => 'paid']);
                return [true, $oldStatus, $payment, 'SUCCESS_INDICATOR'];
            }

            // 2. Check with gateway with retry logic
            $maxRetries = 2;
            for ($attempt = 1; $attempt <= $maxRetries; $attempt++) {
                try {
                    Log::info('Checking payment status with gateway', [
                        'orderRef' => $orderRef,
                        'attempt' => $attempt
                    ]);
                    
                    $gatewayResponse = $this->getPaymentStatusFromGateway($orderRef);
                    
                    // Success case
                    if ($gatewayResponse['result'] === 'SUCCESS' && $gatewayResponse['status'] === 'CAPTURED') {
                        Log::info('Payment verified via gateway', ['orderRef' => $orderRef]);
                        $payment->update(['status' => 'paid']);
                        return [true, $oldStatus, $payment, 'GATEWAY_VERIFIED'];
                    }
                    
                    // Clear failure case
                    if (in_array($gatewayResponse['status'], ['FAILED', 'CANCELLED', 'DECLINED'])) {
                        Log::warning('Payment failed according to gateway', [
                            'orderRef' => $orderRef,
                            'status' => $gatewayResponse['status']
                        ]);
                        $payment->update(['status' => 'failed']);
                        return [false, $oldStatus, $payment, 'GATEWAY_FAILED'];
                    }
                    
                    // If still pending and we have more attempts, wait and retry
                    if ($attempt < $maxRetries) {
                        usleep(1000000 * pow(2, $attempt-1)); // 1s, 2s, 4s backoff
                    }
                    
                } catch (\Exception $e) {
                    Log::error('Gateway status check failed', [
                        'orderRef' => $orderRef,
                        'attempt' => $attempt,
                        'error' => $e->getMessage()
                    ]);
                    
                    if ($attempt === $maxRetries) {
                        // On final failure, mark for manual review
                        $payment->update(['status' => 'requires_review']);
                        return [false, $oldStatus, $payment, 'GATEWAY_ERROR'];
                    }
                }
            }

            // If we get here, payment is still pending after retries
            Log::warning('Payment status remains pending after retries', ['orderRef' => $orderRef]);
            return [false, $oldStatus, $payment, 'STILL_PENDING'];
        });
    }


    public function getPaymentStatusFromGateway(string $orderRef): array
    {
        $url = "{$this->baseUrl}merchant/{$this->merchantId}/order/{$orderRef}";

        try {
            $response = Http::withBasicAuth($this->apiUsername, $this->apiPassword)
                ->acceptJson()
                ->get($url);

            if (!$response->successful()) {
                // Handle API errors, e.g., log the error or throw an exception.
                // For now, return a default failed status.
                return [
                    "status" => "ERROR",
                    "result" => "ERROR",
                    "message" => "API request failed: " . $response->body()
                ];
            }

            $body = $response->json();

            // The API returns the order status in the 'status' field at the top level.
            // It also provides a 'result' field.
            // A successful payment will have a status of 'CAPTURED' or 'AUTHORIZED'
            // and a result of 'SUCCESS'.
            return [
                "status" => $body['status'] ?? 'UNKNOWN',
                "result" => $body['result'] ?? 'UNKNOWN',
                "order_id" => $body['id'] ?? null,
                // You can add more fields if needed, like totalCapturedAmount, currency, etc.
            ];

        } catch (\Exception $e) {
            // Handle network errors or other exceptions.
            return [
                "status" => "EXCEPTION",
                "result" => "EXCEPTION",
                "message" => $e->getMessage()
            ];
        }
    }

public function handleSuccessfulPayment(NetworkPaymentSession $networkPayment, string $paymentType = 'wallet')
{
    return DB::transaction(function () use ($networkPayment, $paymentType) {
        $tripId = null;
        $currencyId = Currency::where('code', 'JOD')->value('id');

        try {
            // Step 1: Create Invoice (payment record)
            $invoice = Invoice::create([
                'user_id' => $networkPayment->user_id,
                'trip_id' => null, // Will update if trip payment
                'currency_id' => $currencyId,
                'amount' => $networkPayment->amount,
                'status' => 'paid',
                'payment_gateway_id' => 1,
                'paid_at' => now(),
            ]);

            // Step 2: Create PaymentTransaction
            $paymentTransaction = PaymentTransaction::create([
                'invoice_id' => $invoice->id,
                'user_id' => $networkPayment->user_id,
                'payment_gateway_id' => 1,
                'amount' => $networkPayment->amount,
                'status' => 'success',
                'transaction_reference' => $networkPayment->order_ref,
                'response_data' => $networkPayment->metadata,
                'network_payment_session_id' => $networkPayment->id,
            ]);

            // Step 3: Process based on payment type (AFTER payment is recorded)
            switch ($paymentType) {
                case 'wallet':
                    $this->processWalletRecharge($networkPayment, $paymentTransaction);
                    break;
                    
                case 'trip':
                    $tripId = $this->processTripPayment($networkPayment);
                    // Update invoice with trip_id
                    $invoice->update(['trip_id' => $tripId]);
                    break;
                    
                default:
                    throw new \Exception("Unknown payment type: {$paymentType}");
            }

            Log::info("Payment processed successfully", [
                'payment_type' => $paymentType,
                'payment_transaction_id' => $paymentTransaction->id,
                'invoice_id' => $invoice->id,
                'amount' => $networkPayment->amount
            ]);

            return $tripId;

        } catch (\Exception $e) {
            Log::error("Payment processing failed", [
                'payment_type' => $paymentType,
                'network_payment_id' => $networkPayment->id,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    });
}

    private function processWalletRecharge(NetworkPaymentSession $networkPayment, PaymentTransaction $paymentTransaction)
    {
        $user = User::findOrFail($networkPayment->user_id);
        
        // Get or create wallet
        $wallet = $user->wallet()->firstOrCreate([], ['balance' => 0]);

        $balance = $this->currencyService->convertToUSD($networkPayment->amount, "JOD");


        
        $wallet->balance += $balance;
        $wallet->save();

        $this->firebaseService->sendWalletUpdateNotification(
            $user->id,
            $networkPayment->amount,
            'recharge',
            null
        );
        
        WalletTransaction::create([
            'wallet_id' => $wallet->id,
            'amount' => $balance,
            'transaction_type' => 'recharge',
            'reference_type' => 'recharge_code',
            'reference_id' => $paymentTransaction->id,
            'trip_id' => null,
            'payment_transaction_id' => $paymentTransaction->id,
            'description' => 'Wallet recharge via MPGS payment gateway'
        ]);
        
        Log::info("Wallet recharge completed", [
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'amount' => $networkPayment->amount,
            'payment_transaction_id' => $paymentTransaction->id
        ]);
    }


    private function processTripPayment(NetworkPaymentSession $networkPayment)
    {
         $user = User::find($networkPayment->user_id);
        if (!$user) {
            throw new \Exception("User not found for payment session");
        }

        $trip = Trip::create([
            'user_id' => $user->id,
            'status' => 'pending',
            'estimated_fare' => $networkPayment->amount,
            'payment_status' => 'paid',
            'payment_method' => 'card',
            'pickup_lat' => 32.5556,
            'pickup_lng' => 35.8292,
            'dropoff_lat' => 1,
            'dropoff_lng' => 1,   
            'requested_at' => now(),
        ]);
        $tripId = $trip->id;

        $this->firebaseService->sendSuccessTripPayment(
            $user->id,
            $networkPayment->amount,
            $tripId,
            'recharge',
            'Mastercard'
        );

        return $tripId;

    }


}
