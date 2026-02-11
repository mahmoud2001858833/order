<?php

namespace App\Http\Controllers\Api\User\Trip;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\Api\CancelTripRequest;
use App\Models\Trip;
use App\Models\Wallet;
use App\Models\Coupon;
use App\Services\Trip\TripService;
use App\Services\Trip\DriverService;
use App\Services\Firebase\FirebaseInstantNotificationService;
use App\Services\CouponService;
use App\Http\Resources\TripResource;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use App\Services\Trip\TripCostService;
use App\Services\Currency\CurrencyService;
use App\Http\Controllers\Api\User\Trip\TripPaymentController;

class TripController extends Controller
{
    protected $tripService;
    protected $driverService;
    protected $firebaseNotificationService;
    protected $couponService;
    protected $tripCostService;
    protected $currencyService;

    public function __construct(
        TripService $tripService,
        DriverService $driverService,
        FirebaseInstantNotificationService $firebaseInstantNotificationService,
        CouponService $couponService,
        TripCostService $tripCostService,
        CurrencyService $currencyService

    ) {
        $this->tripService = $tripService;
        $this->driverService = $driverService;
        $this->firebaseNotificationService = $firebaseInstantNotificationService;
        $this->couponService = $couponService;
        $this->tripCostService = $tripCostService;
        $this->currencyService = $currencyService;
    }

    public function requestTrip(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'start_latitude' => 'required|numeric|between:-90,90',
            'start_longitude' => 'required|numeric|between:-180,180',
            'end_latitude' => 'required|numeric|between:-90,90',
            'end_longitude' => 'required|numeric|between:-180,180',
            'pickup_name' => 'required|string|max:255',
            'dropoff_name' => 'required|string|max:255',
            'vehicle_type_id' => 'nullable|exists:vehicle_types,id',
            'estimated_fare' => 'nullable|numeric|min:0',
            'promo_code' => 'nullable|string',
            'payment_method' => 'nullable|string|in:cash,card,wallet',
            'distance_meters' => 'nullable|numeric|min:0',
            'distance_km' => 'nullable|numeric|min:0',
            'distance_text' => 'nullable|string|max:100',
            'duration_seconds' => 'nullable|numeric|min:0',
            'duration_min' => 'nullable|numeric|min:0',
            'duration_text' => 'nullable|string|max:100',
            'original_fare' => 'nullable|numeric|min:0',
            'trip_id' => 'nullable|exists:trips,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }
        if($request->vehicle_type_id === null && $request->payment_method === 'card'){
            return response()->json([
                'message' => 'Vehicle type is required for card payments',
            ], 400);
        }

        $paymentMethod = $request->payment_method;
        $tripId = $request->trip_id;
        $vehicleTypeId = $request->vehicle_type_id ?? null;
        $couponId = null;
        $originalFare = $request->original_fare ?? $request->estimated_fare;
        $estimatedFare = $request->estimated_fare;
        $discountAmount = 0;

        // For card payments, we don't require trip_id anymore (we create it here)
        // Validate payment method requirements (excluding card trip_id requirement)
        if ($paymentMethod !== 'card') {
            $validationResult = $this->validatePaymentMethod($paymentMethod, $tripId, $request->estimated_fare);
            if ($validationResult) {
                return $validationResult;
            }
        } else {
            // For card payments, validate wallet if needed, but not trip_id
            if ($paymentMethod === 'wallet') {
                $validationResult = $this->validatePaymentMethod($paymentMethod, null, $request->estimated_fare);
                if ($validationResult) {
                    return $validationResult;
                }
            }
        }

        try {
            // Cancel any pending trips
            $this->tripService->cancelPendingTrips(Auth::id());
            // Apply promo code if provided
            if ($request->promo_code) {
                $this->applyPromoCode($request->promo_code, $request->estimated_fare);

                $coupon = Coupon::where('code', $request->promo_code)->first();
                    if ($coupon) {
                        $couponId = $coupon->id;

                        if ($coupon->type === 'percent') {
                            $calculatedDiscount = $originalFare * ($coupon->value / 100);
                        } else {
                            $calculatedDiscount = min($coupon->value, $originalFare);
                        }


                        $calculatedEstimatedFare = $originalFare - $calculatedDiscount;
                        if (abs($calculatedEstimatedFare - $estimatedFare) > 0.01) {
                            Log::warning("Discount mismatch: Calculated: $calculatedEstimatedFare, API: $estimatedFare");
                        }
                        $discountAmount = $originalFare - $estimatedFare;

                    } else {
                        // No coupon, discount should be zero
                        $discountAmount = 0;
                    }
            }

            // Get nearby drivers
            $nearbyDrivers = $this->driverService->getNearbyDrivers(
                $request->start_latitude,
                $request->start_longitude,
                $vehicleTypeId
            );

            // Filter drivers with sufficient wallet balance
            $filteredDrivers = $this->filterDriversByWalletBalance($nearbyDrivers, $vehicleTypeId, $request->estimated_fare);
            $user = Auth::user();
            Log::info("user currency: " . $user->country->code);
            // Create trip
            $request->merge(['coupon_id' => $couponId]);
            $request->merge(['discount_amount' => $discountAmount]);
            $trip = $this->tripService->createTrip($request->all());
            Log::info("trip estimated fare (USD): " . $trip->estimated_fare);

            $trip->estimated_fare = $this->currencyService->convertFromUSD($trip->estimated_fare, $user->country->code);
            Log::info("trip estimated fare (" . $user->country->code . "): " . $trip->estimated_fare);


            $trip = Trip::with('tripDetails')->find( $trip->id);
            $trip->estimated_fare = $this->currencyService->convertFromUSD($trip->estimated_fare, $user->country->code);

            // If card payment, create Stripe checkout session
            $checkoutData = null;
            if ($paymentMethod === 'card') {
                try {
                    $tripPaymentController = app(TripPaymentController::class);
                    $checkoutResult = $tripPaymentController->createCheckoutSessionForTrip($trip, $user);

                    if (isset($checkoutResult['success']) && $checkoutResult['success']) {
                        $checkoutData = $checkoutResult['data'];
                    } else {
                        Log::error('Failed to create Stripe checkout session for trip: ' . $trip->id, [
                            'error' => $checkoutResult['message'] ?? 'Unknown error'
                        ]);
                    }
                } catch (\Exception $e) {
                    Log::error('Error creating Stripe checkout session in requestTrip: ' . $e->getMessage());
                    // Continue without checkout URL - user can create it manually later
                }
            }

            // Send notifications to drivers ONLY if payment is NOT card (card payments wait for payment confirmation)
            if ($paymentMethod !== 'card') {
                $this->sendDriverNotifications($filteredDrivers, $trip, $user);
            }

            $response = [
                'message' => 'Trip request sent to available drivers.',
                'status' => true,
                'trip_id' => $trip->id
            ];

            // Add checkout URL if card payment
            if ($paymentMethod === 'card' && $checkoutData) {
                $response['payment'] = [
                    'checkout_url' => $checkoutData['checkout_url'] ?? null,
                    'session_id' => $checkoutData['session_id'] ?? null,
                ];
                $response['message'] = 'Trip created. Please complete payment to proceed.';
            }

            return response()->json($response);

        } catch (\Exception $e) {
            Log::error("Trip request failed: " . $e->getMessage());
            return response()->json(['status' => false, 'message' => 'Internal server error'], 500);
        }
    }

    public function cancelTrip(CancelTripRequest $request, $tripId)
    {
        try {
            $trip = Trip::findOrFail($tripId);

            if ($trip->user_id !== Auth::id()) {
                return response()->json(['message' => 'Unauthorized, not the user who created the trip.'], 403);
            }

            if (!in_array($trip->status, ['accepted', 'pending'])) {
                return response()->json(['message' => 'Trip cannot be cancelled at this stage.'], 400);
            }

            $this->tripService->cancelTrip($trip, $request->validated());

            return response()->json([
                'message' => 'Trip cancelled successfully.',
                'trip_id' => $trip->id
            ]);

        } catch (\Exception $e) {
            return response()->json(['message' => 'Error cancelling the trip: ' . $e->getMessage()], 500);
        }
    }

    public function getTripAndDriverInfo($tripId)
    {
        try {
            $trip = Trip::with(['driver.driverProfile', 'driver.driverProfile.vehicle'])->findOrFail($tripId);

            if ($trip->user_id != Auth::id()) {
                return response()->json(['message' => 'Unauthorized access to this trip.'], 403);
            }

            return new TripResource($trip);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Error fetching the trip: ' . $e->getMessage()], 500);
        }
    }

    public function getDriverByTripId($tripId)
    {
        try {
            $trip = Trip::where('user_id', Auth::id())->findOrFail($tripId);
            $driver = $trip->driver;
            $driver->avatar = asset("storage/" . $driver->avatar);

            return response()->json([
                'message' => 'Driver fetched successfully.',
                'driver' => $driver
            ]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Error fetching the driver: ' . $e->getMessage()], 500);
        }
    }


    public function resendTripNotifications(Request $request)
    {
        try {
            $userId = Auth::id();

            // 1) Find the latest pending trip for this user
            $trip = Trip::with('user')
                ->where('user_id', $userId)
                ->where('status', 'pending')
                ->orderByDesc('id')
                ->first();

            if (!$trip) {
                return response()->json([
                    'message' => 'No pending trip found for this user.',
                    'status'  => false,
                ], 404);
            }

            // 2) Extract data needed to find nearby drivers
            $startLat      = $trip->pickup_lat;
            $startLong     = $trip->pickup_lng;
            $vehicleTypeId = $trip->vehicle_type_id;

            if (!$startLat || !$startLong || !$vehicleTypeId) {
                return response()->json([
                    'message' => 'Trip is missing pickup location or vehicle type.',
                    'status'  => false,
                ], 400);
            }

            // 3) Get nearby drivers using the same service as in requestTrip
            $nearbyDrivers = $this->driverService->getNearbyDrivers(
                $startLat,
                $startLong,
                $vehicleTypeId
            );

            if (empty($nearbyDrivers)) {
                return response()->json([
                    'message' => 'No available drivers to notify at the moment.',
                    'status'  => false,
                ], 200);
            }
            $trip = Trip::with('tripDetails')->find( $trip->id);
            $trip->estimated_fare = $this->currencyService->convertFromUSD($trip->estimated_fare, "JOD");

            // 5) Re-send notifications using the same helper as initial request
            $this->sendDriverNotifications($nearbyDrivers, $trip, $trip->user);

            return response()->json([
                'message'       => 'Trip notifications re-sent to nearby drivers.',
                'status'        => true,
                'trip_id'       => $trip->id,
                'drivers_count' => count($nearbyDrivers),
            ]);
        } catch (\Exception $e) {
            Log::error('Error re-sending trip notifications (no trip id): ' . $e->getMessage());
            return response()->json([
                'message' => 'Error re-sending trip notifications: ' . $e->getMessage(),
                'status'  => false,
            ], 500);
        }
    }

    private function validatePaymentMethod($paymentMethod, $tripId, $estimatedFare)
    {
        $user = Auth::user();

        if ($paymentMethod === 'wallet') {
            $wallet = $user->wallet()->firstOrCreate([], ['balance' => 0]);
            if ($wallet->balance < $estimatedFare) {
                return response()->json([
                    'status' => false,
                    'message' => 'Insufficient wallet balance.',
                    'current_balance' => $wallet->balance,
                    'required_amount' => $estimatedFare,
                    'shortfall' => $estimatedFare - $wallet->balance
                ], 400);
            }
        }

        // Removed: Card payments no longer require trip_id upfront
        // Trip is created first, then payment session is created

        if (in_array($paymentMethod, ['cash', 'wallet']) && $tripId) {
            return response()->json([
                'message' => 'Trip ID should not be provided for cash/wallet payments',
            ], 400);
        }

        return null;
    }

    private function applyPromoCode($promoCode, $estimatedFare)
    {
        $coupon = Coupon::where('code', $promoCode)->first();
        $user = Auth::user();

        if ($coupon && $coupon->isValidFor($user, $estimatedFare)) {
            $this->couponService->recordUsage($user, $coupon);

            if ($coupon->max_uses == 1 || $coupon->max_uses_per_user == 1) {
                $coupon->update(['is_active' => false]);
            }
        }
    }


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


    private function sendDriverNotifications($drivers, $trip, $user)
    {
        $trip->user = $user;

        foreach ($drivers as $driver) {
            try {
                Log::info("Sending Firebase notification to driver: " . $driver['driver_id'] . " for trip: " . $trip->id);
                $this->firebaseNotificationService->sendTripRequestToDriver($driver['driver_id'], $trip, $user);
            } catch (\Exception $e) {
                Log::error("Error sending Firebase notification to driver: " . $e->getMessage());
            }
        }
    }
}
