<?php

namespace App\Http\Controllers\Api\User\Trip;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Services\Location\GeohashService;
use App\Services\Location\DistanceService;
use App\Services\Trip\TripCostService; 
use App\Models\DriverAvailability;
use App\Models\Trip;
use App\Models\Vehicle\VehicleType;
use Carbon\Carbon;
use Kreait\Firebase\Messaging\CloudMessage;
use Illuminate\Support\Facades\Validator;
use App\Services\Firebase\FirebaseService;
use App\Models\Vehicle\Vehicle;
use App\Models\DriverProfile;
use App\Http\Resources\TripResource;
use App\Models\Wallet;
use Illuminate\Support\Facades\DB;
use App\Models\TripHistory;
use App\Models\Coupon;
use Illuminate\Support\Facades\Auth;
use App\Services\Firebase\FirebaseInstantNotificationService;
use App\Http\Requests\Api\CancelTripRequest;
use App\Models\CancelReason;
use App\Services\Currency\CurrencyService;
use App\Services\CouponService; 
use Illuminate\Support\Facades\Log;
use App\Models\WalletTransaction;

class UserTripController extends Controller
{
    protected $geohashService;
    protected $distanceService;
    protected $firebase;
    protected $tripCostService;
    protected $FirebaseInstantNotificationService;
    protected $currencyService; 
    protected $couponService;
    

    public function __construct(GeohashService $geohashService, DistanceService $distanceService, FirebaseService $firebaseService,FirebaseInstantNotificationService $firebaseInstantNotificationService,CurrencyService $currencyService, CouponService $couponService)
    {
        $this->geohashService = $geohashService;
        $this->distanceService = $distanceService;
        $this->firebase = $firebaseService;
        $this->tripCostService = new TripCostService();
        $this->FirebaseInstantNotificationService = $firebaseInstantNotificationService;
        $this->currencyService = $currencyService;
        $this->couponService = $couponService;
        
    }


    public function fetchVehicleTypes(Request $request)
    {

        $validator = Validator::make($request->all(), [
            'start_latitude' => 'required|numeric|between:-90,90',
            'start_longitude' => 'required|numeric|between:-180,180',
            'end_latitude' => 'required|numeric|between:-90,90',
            'end_longitude' => 'required|numeric|between:-180,180',
            'promo_code' => 'nullable|string',
            'ETA' => 'nullable|integer|min:1',
            'distance_km' => 'nullable|numeric|min:0',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }
        $startLat = $request->start_latitude;
        $startLong = $request->start_longitude;
        $endLat = $request->end_latitude;
        $endLong = $request->end_longitude;

        // Validate that all necessary location data is provided
        if (!$startLat || !$startLong || !$endLat || !$endLong) {
            return response()->json([
                'message' => 'Start and end locations (latitude and longitude) are required.',
            ], 400);
        }

        $distance = $request->distance_km ?? $this->calculateDistance($startLat, $startLong, $endLat, $endLong);
        $vehicleTypes = VehicleType::where('is_active', true)
            ->get([
                'id',
                'name',
                'icon_url',
                'start_fare',
                'day_per_km_rate',
                'night_per_km_rate',
                'day_per_minute_rate',
                'night_per_minute_rate'
            ])
            ->map(function ($type) use ($request, $distance) {

                if ($type->icon_url) {
                    $type->icon_url = asset($type->icon_url);
                }

                $currentHour = Carbon::now()->hour;
                $isNightTime = ($currentHour >= 18 || $currentHour < 6);

                $perKmRate = $isNightTime ? $type->night_per_km_rate : $type->day_per_km_rate;
                $perMinuteRate = $isNightTime ? $type->night_per_minute_rate : $type->day_per_minute_rate;


                $ETA = $request->ETA; 

                $promoApplied = false;
                $couponCode   = $request->promo_code;

                $totalBeforeDiscountUSD = $type->start_fare + ($distance * $perKmRate) + ($ETA * $perMinuteRate);

                $discountedTotalUSD = $totalBeforeDiscountUSD;

                if (!empty($couponCode)) {

                    $coupon = Coupon::where('code', $couponCode)->first();
                    $user   = $request->user() ?? Auth::user(); 

                    if (!empty($couponCode) && $coupon && $user && $coupon->isValidFor($user, $totalBeforeDiscountUSD)) {
                        $discountedTotalUSD = $coupon->applyDiscount($totalBeforeDiscountUSD);
                        $promoApplied = true;
                    }
                }
                $user = $request->user() ?? Auth::user();
                $currencyCode = 'USD';

                if ($user && $user->country) {

                    if (strtolower($user->country->code) === 'jod') {
                        $currencyCode = 'JOD';
                    } elseif (strtolower($user->country->code) === 'syp') {
                        $currencyCode = 'SYP';
                    }
                }

                $totalBeforeDiscount = $this->currencyService->convertFromUSD($totalBeforeDiscountUSD, $currencyCode);
                $discountedTotal     = $this->currencyService->convertFromUSD($discountedTotalUSD, $currencyCode);

                $formattedPrice = $this->currencyService->formatMoney($discountedTotal, $currencyCode);

                return [
                    'id'     => $type->id,
                    'name'   => $type->name,
                    'avatar' => $type->icon_url,
                    'price'  => $discountedTotal,
                    'meta'   => [
                        'total_before_discount'     => $totalBeforeDiscount,
                        'coupon_applied' => $promoApplied,
                        'coupon_code'    => $couponCode ?? null,
                    ],
                ];
            });

        return response()->json([
            'status' => true,
            'vehicle_types' => $vehicleTypes,
        ]);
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
            'vehicle_type_id' => 'required|exists:vehicle_types,id',
            'estimated_fare' => 'nullable|numeric|min:0',
            'promo_code' => 'nullable|string',

            'payment_method' => 'nullable|string|in:cash,card,wallet',

            'distance_meters' => 'nullable|numeric|min:0',
            'distance_km' => 'nullable|numeric|min:0',
            'distance_text' => 'nullable|string|max:100',
            'duration_seconds' => 'nullable|numeric|min:0',
            'duration_min' => 'nullable|numeric|min:0',
            'duration_text' => 'nullable|string|max:100',
            'trip_id' => 'nullable|exists:trips,id',

        ]);
        
        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $paymentMethod = $request->payment_method;
        $tripId = $request->trip_id;

        if($paymentMethod == 'card' && !$tripId){
            return response()->json([
                'message' => 'Trip ID is required for card payments',
            ], 400);
        }

        $user = Auth::user();
        $wallet = $user->wallet()->firstOrCreate([], ['balance' => 0]);
        if ($paymentMethod === 'wallet' && $wallet->balance < $request->estimated_fare) {
            return response()->json([
                'status' => false,
                'message' => 'Insufficient wallet balance. Please recharge your wallet or choose another payment method.',
                'current_balance' => $wallet->balance,
                'required_amount' => $request->estimated_fare,
                'shortfall' => $request->estimated_fare - $wallet->balance
            ], 400);
        }
        if($tripId){
            $existingTrip = Trip::find($tripId);
            if(!$existingTrip){
                return response()->json([
                    'message' => 'Trip not found for the provided Trip ID',
                ], 404);
            }
            if($existingTrip->user_id !== Auth::id()){
                return response()->json([
                    'message' => 'Unauthorized access to the provided Trip ID',
                ], 403);
            }

            if($existingTrip->payment_status !== 'paid' || $existingTrip->payment_method !== 'card'){
                return response()->json([
                    'message' => 'Trip must have paid status and card payment method',
                ], 400);
            }
        }


        // For cash/wallet: trip should not be pre-created
        if (in_array($paymentMethod, ['cash', 'wallet']) && $tripId) {
            return response()->json([
                'message' => 'Trip ID should not be provided for cash/wallet payments',
            ], 400);
        }

        $userLat = $request->start_latitude;
        $userLong = $request->start_longitude;
        $endLat = $request->end_latitude;
        $endLong = $request->end_longitude;
        $pickupName = $request->pickup_name;
        $dropoffName = $request->dropoff_name;
        $vehicleTypeId = $request->vehicle_type_id;

        if (!$userLat || !$userLong || !$endLat || !$endLong) {
            return response()->json([
                'message' => 'Start and end locations (latitude and longitude) are required.',
            ], 400);
        }

        $this->cancelPendingTrip();

        try {


            $promoCode = $request->promo_code;

            if ($promoCode) {
                $coupon = Coupon::where('code', $promoCode)->first();

                if ($coupon && $coupon->isValidFor(Auth::user(), $request->estimated_fare)) {
                    $this->couponService->recordUsage(Auth::user(), $coupon);

                    // if one-time use, disable it
                    if ($coupon->max_uses == 1 || $coupon->max_uses_per_user == 1) {
                        $coupon->is_active = false;
                        $coupon->save();
                    }
                }
            }

            $userGeohash = $this->geohashService->encode($userLat, $userLong, 6);
            $drivers = $this->getNearbyDrivers($userGeohash, $vehicleTypeId);

            $filteredDrivers = [];
            foreach ($drivers as $driver) {
                $wallet = Wallet::where('user_id', $driver['driver_id'])->first();

                $tripCost = $this->tripCostService->calculateTripCost($vehicleTypeId, $request->estimated_fare);


                if ($wallet && $wallet->balance > $tripCost) {
                    $filteredDrivers[] = $driver;
                }
            }

            
            $trip = $this->createTrip($userLat, $userLong, $endLat, $endLong, $vehicleTypeId);
            $this->firebase->storeTripInFirebase($trip->id, 'pending');

            foreach ($filteredDrivers as $driver) {
                $this->sendDriverNotification($driver, $trip);
            }

            return response()->json([
                'message' => 'Trip request sent to available drivers.',
                'status' => true,
                'trip_id' => $trip->id
            ]);
        } catch (\Exception $e) {
            \Log::error("Trip request failed: " . $e->getMessage());
            return response()->json(['status' => false, 'message' => 'Internal server error'], 500);
        }
    }


public function cancelTrip(CancelTripRequest $request, $tripId)
{
    DB::beginTransaction();
    try {
        $trip = Trip::findOrFail($tripId);

        if ($trip->user_id !== auth()->user()->id) {
            return response()->json(['message' => 'Unauthorized, not the user who created the trip.'], 403);
        }

        if ($trip->status !== 'accepted' && $trip->status !== 'pending') {
            return response()->json(['message' => 'Trip cannot be cancelled at this stage.'], 400);
        }

        $oldStatus = $trip->status;

        // Refund wallet if payment was via wallet and paid
        if ($trip->payment_method === 'wallet' && $trip->payment_status === 'paid') {
            $wallet = auth()->user()->wallet()->firstOrCreate([], ['balance' => 0]);
            $wallet->balance += $trip->estimated_fare;
            $wallet->save();

            WalletTransaction::create([
                'wallet_id' => $wallet->id,
                'amount' => $trip->estimated_fare,
                'transaction_type' => 'recharge',
                'reference_type' => 'trip',
                'reference_id' => $trip->id,
                'trip_id' => $trip->id,
                'payment_transaction_id' => null,
                'description' => 'Refund for cancelled trip'
            ]);

            \Log::info("Refunded wallet for cancelled trip: " . $trip->id);
        }

        $trip->status = 'cancelled';
        $trip->cancelled_by = 'user';
        $trip->cancel_reason_id = $request->cancel_reason_id;
        $trip->cancel_reason_note = $request->cancel_reason_note;
        $trip->cancelled_at = now();
        $trip->save();

        TripHistory::create([
            'trip_id' => $trip->id,
            'user_id' => auth()->user()->id,
        ]);

        if ($oldStatus === 'accepted' && $trip->driver_id) {
            $driverAvailability = DriverAvailability::where('driver_id', $trip->driver_id)->first();
            if ($driverAvailability) {
                $driverAvailability->is_available = true;
                $driverAvailability->save();
            }

            // NOTIFICATION: Send cancellation to driver
            $this->FirebaseInstantNotificationService->sendTripCancelledByUser(
                $trip->driver_id,
                $trip->id,
                auth()->user()->name
            );
        }

        $this->firebase->storeTripInFirebase($trip->id, 'cancelled');

        DB::commit();

        return response()->json([
            'message' => 'Trip cancelled successfully.',
            'trip_id' => $trip->id
        ]);
    } catch (\Exception $e) {
        DB::rollBack();
        return response()->json(['message' => 'Error cancelling the trip: ' . $e->getMessage()], 500);
    }
}


    private function getNearbyDrivers($userGeohash, $vehicleTypeId)
    {
        try {

            $drivers = $this->firebase->getDriversByGeohashPrefix($userGeohash);

            if (empty($drivers)) {
                \Log::info("No drivers found for geohash: " . $userGeohash);
                return [];
            }


            $availableDrivers = [];
            if ($drivers) {
                foreach ($drivers as $driverId => $driverData) {

                    $driverProfile = DriverProfile::where('user_id', $driverId)->first();

                    if (!$driverProfile) {
                        \Log::warning("Driver {$driverId} found in Firebase but not in database. Removing from Firebase.");
                        $this->firebase->deleteDriverRecord($driverId); // Make sure you implement deleteDriverRecord in FirebaseService
                        continue;
                    }

                    if (!$driverProfile->driver) {
                        \Log::info("Driver profile {$driverId} has no associated driver record.");
                        continue;
                    }

                    $vehicle = Vehicle::where('driver_profile_id', $driverProfile->id)->first();
                    if (!$vehicle) {
                        \Log::warning("Driver {$driverId} has no vehicle. Removing from Firebase.");
                        $this->firebase->deleteDriverRecord($driverId);
                        continue;
                    }


                    \Log::info("Checking driver: " . $driverId . " for vehicle type: " . $vehicleTypeId);

                    if (
                        isset(
                        $driverData['geohash'],
                        $driverData['lat'],
                        $driverData['long']
                    )
                    ) {
                        if (
                            $driverProfile->is_driver_verified
                            && $driverProfile->driver && $driverProfile->driver->is_online
                            && $this->isDriverAvailable($driverId)
                            && $vehicle->vehicle_type_id == $vehicleTypeId
                        ) {

                            $availableDrivers[] = [
                                'driver_id' => $driverId,
                                'geohash' => $driverData['geohash'],
                                'lat' => $driverData['lat'],
                                'long' => $driverData['long']
                            ];
                        }
                    }
                }
            }
            if (!$driverProfile->driver) {
                \Log::info("Driver profile {$driverId} has no associated driver record.");
            }
            \Log::info("Found " . count($availableDrivers) . " available drivers for geohash: " . $userGeohash);

            return $availableDrivers;

        } catch (\Exception $e) {
            \Log::error("Firebase error: " . $e->getMessage());
            return [];
        }
    }

    private function isDriverAvailable($driverId)
    {
        $driverAvailability = DriverAvailability::where('driver_id', $driverId)->first();
        if (!$driverAvailability) {
            \Log::info("No availability record found for driver: " . $driverId);
            return true;
        }
        return $driverAvailability->is_available;
    }

    private function createTrip($userLat, $userLong, $endLat, $endLong, $vehicleTypeId)
    {
        $pickupName = request()->pickup_name;
        $dropoffName = request()->dropoff_name;
        $estimatedFare = request()->estimated_fare;
        $paymentMethod = request()->payment_method ?? 'cash';
        $tripId = request()->trip_id; 
        
        $userId = auth()->id(); 

        // Case 1: Card payment with existing trip ID - UPDATE existing trip
        if ($paymentMethod === 'card' && $tripId) {
            $trip = Trip::find($tripId);
            
            if (!$trip) {
                throw new \Exception("Trip not found for card payment");
            }
            
            if ($trip->user_id !== $userId) {
                throw new \Exception("Unauthorized access to trip");
            }

            $trip->update([
                'pickup_lat' => $userLat,
                'pickup_lng' => $userLong,
                'dropoff_lat' => $endLat,
                'dropoff_lng' => $endLong,
                'pickup_name' => $pickupName,
                'dropoff_name' => $dropoffName,
                'vehicle_type_id' => $vehicleTypeId,
            ]);

            // Update or create trip details
            $trip->tripDetails()->updateOrCreate(
                ['trip_id' => $trip->id],
                [
                    'distance_meters' => request()->distance_meters,
                    'distance_km' => request()->distance_km,
                    'distance_text' => request()->distance_text,
                    'duration_seconds' => request()->duration_seconds,
                    'duration_min' => request()->duration_min,
                    'duration_text' => request()->duration_text,
                ]
            );

            \Log::info("Trip updated for card payment: " . $trip->id);

        } 
       // Case 2: Wallet payment - CREATE new trip and deduct funds
    else if ($paymentMethod === 'wallet') {
            $wallet = Auth::user()->wallet()->firstOrCreate([], ['balance' => 0]);

    if ($wallet->balance < $estimatedFare) {
        throw new \Exception('Insufficient wallet balance');
    }
        if ($wallet->balance < $estimatedFare) {
            return response()->json([
                'message' => 'Insufficient wallet balance. Please recharge your wallet or choose another payment method.',
                'current_balance' => $wallet->balance,
                'required_amount' => $estimatedFare,
                'shortfall' => $estimatedFare - $wallet->balance
            ], 400);
        }

        $trip = new Trip();
        $trip->user_id = $userId; 
        $trip->pickup_lat = $userLat;
        $trip->pickup_lng = $userLong;
        $trip->dropoff_lat = $endLat;
        $trip->dropoff_lng = $endLong;
        $trip->pickup_name = $pickupName;
        $trip->dropoff_name = $dropoffName;
        $trip->estimated_fare = $estimatedFare;
        $trip->vehicle_type_id = $vehicleTypeId;
        $trip->payment_method = $paymentMethod; 
        $trip->payment_status = "pending";
        $trip->status = 'pending';
        $trip->save();

        // Process wallet payment
        $this->processWalletPayment($trip);

        $trip->tripDetails()->create([
            'distance_meters' => request()->distance_meters,
            'distance_km' => request()->distance_km,
            'distance_text' => request()->distance_text,
            'duration_seconds' => request()->duration_seconds,
            'duration_min' => request()->duration_min,
            'duration_text' => request()->duration_text,
        ]);

        \Log::info("New trip created for wallet payment: " . $trip->id);
    }
    // Case 3: Cash payment - CREATE new trip
    else {
        $trip = new Trip();
        $trip->user_id = $userId; 
        $trip->pickup_lat = $userLat;
        $trip->pickup_lng = $userLong;
        $trip->dropoff_lat = $endLat;
        $trip->dropoff_lng = $endLong;
        $trip->pickup_name = $pickupName;
        $trip->dropoff_name = $dropoffName;
        $trip->estimated_fare = $estimatedFare;
        $trip->vehicle_type_id = $vehicleTypeId;
        $trip->payment_method = $paymentMethod; 
        $trip->payment_status = "pending"; // Will be paid after trip completion
        $trip->status = 'pending';
        $trip->save();

        $trip->tripDetails()->create([
            'distance_meters' => request()->distance_meters,
            'distance_km' => request()->distance_km,
            'distance_text' => request()->distance_text,
            'duration_seconds' => request()->duration_seconds,
            'duration_min' => request()->duration_min,
            'duration_text' => request()->duration_text,
        ]);

        \Log::info("New trip created for cash payment: " . $trip->id);
    }
        return $trip;
    }
    // Add this new method
    private function processWalletPayment(Trip $trip)
    {
        DB::transaction(function () use ($trip) {
            $user = Auth::user();
            $wallet = $user->wallet()->firstOrCreate([], ['balance' => 0]);

            if ($wallet->balance < $trip->estimated_fare) {
                throw new \Exception('Insufficient wallet balance');
            }

            // Deduct from wallet
            $wallet->balance -= $trip->estimated_fare;
            $wallet->save();

            // Create wallet transaction
            WalletTransaction::create([
                'wallet_id' => $wallet->id,
                'amount' => -$trip->estimated_fare,
                'transaction_type' => 'deduction',
                'reference_type' => 'trip',
                'reference_id' => $trip->id,
                'trip_id' => $trip->id,
                'payment_transaction_id' => null,
                'description' => 'Trip payment via wallet'
            ]);

            // Update trip payment status
            $trip->payment_status = 'paid';
            $trip->save();
            
            \Log::info("Wallet payment processed for trip: " . $trip->id);
        });
    }
     private function sendDriverNotification($driver, $trip)
    {
        try {
            Log::info("Sending Firebase notification to driver: " . $driver['driver_id'] . " for trip: " . $trip);
            $this->FirebaseInstantNotificationService->sendTripRequestToDriver(
                $driver['driver_id'],
                $trip,
            );

        } catch (\Exception $e) {
            \Log::error("Error sending Firebase notification to driver: " . $e->getMessage());
        }
    }


    protected function calculateGeohashDistance($userGeoHash, $driverGeoHash)
    {
        $user = $this->geohashService->decode($userGeoHash);
        $driver = $this->geohashService->decode($driverGeoHash);

        return $this->distanceService->haversine(
            $user['latitude'],
            $user['longitude'],
            $driver['latitude'],
            $driver['longitude']
        );
    }


    protected function calculateDistance($startLat, $startLong, $endLat, $endLong)
    {
        $earthRadius = 6371;

        $latDiff = deg2rad($endLat - $startLat);
        $longDiff = deg2rad($endLong - $startLong);

        $a = sin($latDiff / 2) * sin($latDiff / 2) +
            cos(deg2rad($startLat)) * cos(deg2rad($endLat)) *
            sin($longDiff / 2) * sin($longDiff / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        // Distance in kilometers
        return $earthRadius * $c;
    }


    private function cancelPendingTrip()
    {
        $userId = auth()->id();

        $pendingTrip = Trip::where('user_id', $userId)
            ->where('status', 'pending')
            ->orderBy('id', 'desc')
            ->first();

        if ($pendingTrip) {
            // Refund wallet if payment was via wallet and paid
            if ($pendingTrip->payment_method === 'wallet' && $pendingTrip->payment_status === 'paid') {
                DB::transaction(function () use ($pendingTrip) {
                    $wallet = auth()->user()->wallet()->firstOrCreate([], ['balance' => 0]);
                    $wallet->balance += $pendingTrip->estimated_fare;
                    $wallet->save();

                    WalletTransaction::create([
                        'wallet_id' => $wallet->id,
                        'amount' => $pendingTrip->estimated_fare,
                        'transaction_type' => 'recharge',
                        'reference_type' => 'trip',
                        'reference_id' => $pendingTrip->id,
                        'trip_id' => $pendingTrip->id,
                        'payment_transaction_id' => null,
                        'description' => 'Refund for cancelled trip'
                    ]);
                });
            }

            $pendingTrip->status = 'cancelled';
            $pendingTrip->cancelled_by = 'user';
            $pendingTrip->cancelled_at = now();
            $pendingTrip->save();

            \Log::info("Cancelled the previous pending trip with ID: " . $pendingTrip->id);
        }
    }


    public function getTripAndDriverInfo($tripId)
    {
        try {
            $trip = Trip::with(['driver.driverProfile', 'driver.driverProfile.vehicle'])->findOrFail($tripId);

            if ($trip->user_id != auth()->id()) {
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
            $trip = Trip::where('user_id', auth()->id()) // Ensure the user is the one who created the trip
                ->findOrFail($tripId);

            // Get the driver associated with the trip
            $driver = $trip->driver;

            return response()->json([
                'message' => 'Driver fetched successfully.',
                'driver' => $driver
            ]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Error fetching the driver: ' . $e->getMessage()], 500);
        }
    }


    public function getNearbyDriversByGeohash(Request $request)
    {
        $request->validate([
            'lat' => 'required|numeric',
            'lng' => 'required|numeric',
        ]);

        $lat = $request->lat;
        $lng = $request->lng;
        $userGeohash = $this->geohashService->encode($lat, $lng, 6);

        $drivers = $this->firebase->getDriversByGeohashPrefix($userGeohash);

        if (empty($drivers)) {
            \Log::info("No drivers found for geohash: " . $userGeohash);
            return response()->json([
                'status' => true,
                'drivers' => [],
            ]);
        }

        $availableDrivers = [];
        if ($drivers) {
            foreach ($drivers as $driverId => $driverData) {
                $driverProfile = DriverProfile::where('user_id', $driverId)->first();
                
                // Check if driver profile exists and has driver record
                if (!$driverProfile) {
                    \Log::warning("Driver {$driverId} found in Firebase but not in database. Removing from Firebase.");
                    $this->firebase->deleteDriverRecord($driverId);
                    continue;
                }

                // Check if driver profile has associated driver record
                if (!$driverProfile->driver) {
                    \Log::info("Driver profile {$driverId} has no associated driver record.");
                    continue;
                }

                $vehicle = Vehicle::where('driver_profile_id', $driverProfile->id)->first();
                if (!$vehicle) {
                    \Log::warning("Driver {$driverId} has no vehicle. Removing from Firebase.");
                    $this->firebase->deleteDriverRecord($driverId);
                    continue;
                }

                if (isset($driverData['geohash'], $driverData['lat'], $driverData['long'])) {
                    if ($driverProfile->is_driver_verified 
                        && $driverProfile->driver->is_online 
                        && $this->isDriverAvailable($driverId)) {
                        
                        $availableDrivers[] = [
                            'driver_id' => $driverId,
                            'geohash' => $driverData['geohash'],
                            'lat' => $driverData['lat'],
                            'long' => $driverData['long']
                        ];
                    }
                }
            }
        }

        \Log::info("Found " . count($availableDrivers) . " available drivers for geohash: " . $userGeohash);

        return response()->json([
            'status' => true,
            'drivers' => $availableDrivers,
        ]);
    }

}