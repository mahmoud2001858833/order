<?php

namespace App\Http\Controllers\Api\Shared\Payment;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Services\Payment\MPGSService;
use App\Models\User;
use App\Models\Currency;
use App\Models\PaymentTransaction;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use App\Models\NetworkPaymentSession;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;


class PaymentController extends Controller
{
    protected $mpgs;

    public function __construct(MPGSService $mpgs)
    {
        $this->mpgs = $mpgs;
    }


    public function recharge(Request $request)
    {
        $request->validate([
            'amount'  => 'required|numeric|min:0.1',
            'currency'=> 'nullable|string|max:3',
            "return_url" => "required|url",
            "payment_type" => "nullable|string|in:wallet,trip"
            

        ]);

        $user = Auth::user();

        $amount = $request->amount;
        $currency = $request->currency ?? 'JOD';
        $type = $request->payment_type ?? 'wallet';

        $sumLast24Hours = NetworkPaymentSession::whereIn('status', ['paid', 'pending'])
            ->where("user_id", $user->id)
            ->where('created_at', '>=', now()->subDay())
            ->sum('amount');

        $limit = 20_000;
        if ($amount > $limit - $sumLast24Hours) {
            throw ValidationException::withMessages([
                'amount' => ["You cannot recharge more than the daily limit. Maximum allowed now: " . ($limit - $sumLast24Hours)]
            ]);
        }

        $info = $this->mpgs->createCheckoutSession(
            $user->id, 
            $amount, 
            "JOD", 
            null, 
            returnUrl: $request->return_url,
            metadata: ['payment_type' => '' . $type] 
        );  
        $data = [
            "session_id" => $info["session_id"],
            "currency" => $info["currency"],
            "amount" => $info["amount"],
            "merchant_id" => $info["merchant_id"],
            "order_id" => $info["order_id"],
            "return_url" => $info["return_url"]
        ];

        return response()->json([
            "status" => "success",
            "message" => __("Session Created Successfully"),
            "data" => $data
        ]);

    }



    public function markAsSuccess(Request $request)
    {
        $validated = $request->validate([
            'orderRef' => 'required|string',
            'successIndicator' => 'required|string',
        ]);
        $networkPayment = NetworkPaymentSession::where('order_ref', $validated['orderRef'])->first();
        if (!$networkPayment) {
            Log::warning('markAsSuccess called with invalid orderRef', [
                'orderRef' => $validated['orderRef'],
                'user_id' => Auth::id()
            ]);
            return response()->json([
                'status' => 'error',
                'message' => __('Invalid order reference'),
            ], 400);
        }
        $metadata = $networkPayment->metadata ?? ["payment_type" => "wallet"];

        if (!is_array($metadata)) {
            $metadata = json_decode($metadata, true) ?? [];
        }

        $paymentType = $metadata['payment_type'] ?? 'wallet';
        Log::info('markAsSuccess called', [
            'orderRef' => $validated['orderRef'],
            'paymentType' => $paymentType,
            'user_id' => Auth::id()
        ]);

        [$isSuccess, $oldStatus, $networkPayment, $verificationMethod] = $this->mpgs->verifySuccess(
            $validated['orderRef'],
            $validated['successIndicator']
        );
        if (!$isSuccess) {
            Log::warning('Payment verification failed', [
                'orderRef' => $validated['orderRef'],
                'paymentType' => $paymentType,
                'verificationMethod' => $verificationMethod,
                'oldStatus' => $oldStatus
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => __('Payment verification failed'),
                'reason' => $verificationMethod,
                'current_status' => $oldStatus,
                'payment_type' => $paymentType
            ], 400);
        }

        $needsProcessing = $oldStatus !== 'paid';
        
        if ($needsProcessing) {
            DB::beginTransaction();
            $result = 0;
            try {
                Log::info('Processing payment', [
                    'orderRef' => $validated['orderRef'],
                    'paymentType' => $paymentType,
                    'amount' => $networkPayment->amount,
                    'user_id' => $networkPayment->user_id
                ]);
                
                $result = $this->mpgs->handleSuccessfulPayment($networkPayment, $paymentType);

                DB::commit();
                
                Log::info('Payment processing successful', [
                    'orderRef' => $validated['orderRef'],
                    'paymentType' => $paymentType
                ]);
                
            } catch (\Throwable $e) {
                DB::rollBack();
                
                Log::error('Payment processing failed', [
                    'orderRef' => $validated['orderRef'],
                    'paymentType' => $paymentType,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                
                return response()->json([
                    'status' => 'error',
                    'message' => 'Payment verified but processing failed. Please contact support.',
                    'error_code' => 'PAYMENT_PROCESSING_FAILED',
                    'payment_type' => $paymentType,
                    'trip_id' => $result ?? 0
                ], 500);
            }
        } else {
            Log::info('Payment processing skipped - already processed', [
                'orderRef' => $validated['orderRef'],
                'paymentType' => $paymentType
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Payment completed successfully',
            'verification_method' => $verificationMethod,
            'payment_type' => $paymentType,
            'amount_processed' => $needsProcessing ? $networkPayment->amount : 0,
            'previous_status' => $oldStatus,
            'trip_id' => $result ?? 0
        ]);
    }


















    public function checkStatus(Request $request)
    {
        $request->validate([
            'orderRef' => 'required|string',
        ]);

        $gatewayStatus = $this->mpgs->getPaymentStatusFromGateway($request->orderRef);
        
        $localStatus = NetworkPaymentSession::where('order_ref', $request->orderRef)
            ->first(['status', 'amount', 'currency', 'created_at']);

        return response()->json([
            'gateway_status' => $gatewayStatus['result'] ?? 'UNKNOWN',
            'gateway_details' => $gatewayStatus,
            'local_status' => $localStatus->status ?? 'NOT_FOUND',
            'payment_details' => $localStatus ? [
                'amount' => $localStatus->amount,
                'currency' => $localStatus->currency,
                'created_at' => $localStatus->created_at
            ] : null
        ]);
    }

  

}