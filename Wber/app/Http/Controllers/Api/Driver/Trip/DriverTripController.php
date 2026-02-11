<?php
namespace App\Http\Controllers\Api\Driver\Trip;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Trip;
use Illuminate\Support\Facades\Validator;
use App\Services\Firebase\FirebaseService;
use App\Models\Vehicle\VehicleType;
use Carbon\Carbon;
use App\Services\Location\DistanceService;
use App\Models\DriverAvailability;
use App\Models\Wallet;
use Illuminate\Support\Facades\DB;
use App\Models\TripHistory;
use App\Services\Trip\TripCostService;
use App\Services\Firebase\FirebaseInstantNotificationService;
use App\Models\User;
use App\Services\Currency\CurrencyService;

class DriverTripController extends Controller
{
    protected $firebase;
    protected $distanceService;
    protected $tripCostService;
    protected $FirebaseInstantNotificationService;
    protected $currencyService;

    public function __construct(FirebaseService $firebaseService, DistanceService $distanceService,FirebaseInstantNotificationService $firebaseInstantNotificationService, CurrencyService $currencyService)
    {
        $this->distanceService = $distanceService;
        $this->firebase = $firebaseService;
        $this->tripCostService = new TripCostService();
        $this->FirebaseInstantNotificationService = $firebaseInstantNotificationService;
        $this->currencyService = $currencyService;


    }


    public function acceptTrip(Request $request, $tripId)
    {

        try {
            $trip = Trip::findOrFail($tripId);

            if (!auth()->user()->hasRole('driver')) {
                return response()->json(['message' => 'Unauthorized, not a driver.'], 403);
            }
            $user = auth()->user()->load('driverAvailability','driverProfile');

            if (!$user->driverProfile || !$user->driverProfile->is_driver_verified) {
                return response()->json(['message' => 'driver not verified'], 403);
            }

            if (!$user->driverAvailability || !$user->driverAvailability->is_available) {
                return response()->json(['message' => 'driver not available'], 400);
            }

            // $wallet = Wallet::where('user_id', auth()->user()->id)->first();


            //     $tripCost = $this->tripCostService->calculateTripCost($trip->vehicle_type_id, $trip->estimated_fare);

            // if ($wallet->balance < $tripCost) {
            //     return response()->json(['message' => 'You must have at least 10% of the trip cost in your wallet to accept the trip.'], 422);
            // }

            $activeTrip = Trip::where('driver_id', auth()->user()->id)
                ->whereIn('status', ['accepted', 'in_progress'])
                ->first();

            if ($activeTrip) {
                return response()->json([
                    'message' => 'You are already assigned to another active trip.'
                ], 400);
            }

            if ($trip->status !== 'pending') {
                return response()->json(['message' => 'Trip is no longer available to accept.'], 400);
            }

            $driverId = auth()->user()->id;
            $driverInfo = $this->firebase->getDriverLocationFromFirebase($driverId);
            if (!$driverInfo || !isset($driverInfo['lat'], $driverInfo['lng'])) {
                return response()->json(['message' => 'Unable to get driver location.'], 500);
            }
                $trip->driver_accept_lat = $driverInfo['lat'];
                $trip->driver_accept_lng = $driverInfo['lng'];
                $trip->accepted_at = Carbon::now();

            $trip->status = 'accepted';

            $trip->driver_id = $driverId;
            $trip->save();

            $driverAvailability = DriverAvailability::where('driver_id', auth()->user()->id)->first();
            if ($driverAvailability) {
                $driverAvailability->is_available = false;
                $driverAvailability->save();
            }

            $this->firebase->storeTripInFirebase($trip->id, 'accepted');

                // NOTIFICATION: Send to driver (ALL devices)
            $passenger = User::find($trip->user_id);
            $this->FirebaseInstantNotificationService->sendTripAcceptedToDriver(
                auth()->id(), // User ID instead of token
                $trip->id,
                $passenger->name ?? 'Passenger'
            );

            // NOTIFICATION: Send to passenger (ALL devices)
            $driver = auth()->user()->load('driverProfile');
            $vehicleInfo = $driver->driverProfile->vehicle
                ? $driver->driverProfile->vehicle->make . ' ' . $driver->driverProfile->vehicle->model
                : 'vehicle';
            $this->FirebaseInstantNotificationService->sendTripAcceptedToPassenger(
                $trip->user_id, // Passenger user ID
                $trip->id,
                $driver->name,
                $vehicleInfo
            );
            $user = User::find($trip->user_id);

            return response()->json([
                'message' => 'Trip accepted successfully.',
                'trip' => $trip,
                'user' => [
                    'name' => $user->name,
                    'phone' => $user->phone,
                    'email' => $user->email,
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Error accepting the trip: ' . $e->getMessage()], 500);
        }
    }

    public function startTrip(Request $request, $tripId)
    {

        DB::beginTransaction();

        try {
            $trip = Trip::findOrFail($tripId);

            if (!auth()->user()->hasRole('driver')) {
                return response()->json(['message' => 'Unauthorized, not a driver.'], 403);
            }

            if ($trip->status !== 'accepted') {
                return response()->json(['message' => 'Trip cannot be started.'], 400);
            }

            // $wallet = Wallet::where('user_id', auth()->user()->id)->first();
            // $tripCost = $this->tripCostService->calculateTripCost($trip->vehicle_type_id, $trip->estimated_fare);

            // if ($wallet->balance < $tripCost) {
            //     return response()->json(['message' => 'Insufficient balance to start the trip.'], 422);
            // }

            // $wallet->balance -= $tripCost;
            // $wallet->save();

            // $wallet->transactions()->create([
            //     'amount' => $tripCost,
            //     'transaction_type' => 'deduction',
            //     'description' => 'Trip start deduction for Trip ID: ' . $trip->id,
            // ]);

            // $this->FirebaseInstantNotificationService->sendWalletUpdateNotification(
            //     auth()->id(),
            //     $tripCost,
            //     'deduction',
            //     $trip->id
            // );

            $trip->status = 'in_progress';
            $trip->started_at = Carbon::now();
            $trip->save();

            $driverAvailability = DriverAvailability::where('driver_id', auth()->user()->id)->first();
            if ($driverAvailability) {
                $driverAvailability->is_available = false;
                $driverAvailability->save();
            }
            $this->firebase->storeTripInFirebase($trip->id, 'in_progress');

            $this->FirebaseInstantNotificationService->sendTripStartedToDriver(
                auth()->id(), // User ID instead of token
                $trip->id,
            );

            // NOTIFICATION: Trip started to passenger (ALL devices)
            $this->FirebaseInstantNotificationService->sendTripStartedToPassenger(
                $trip->user_id, // Passenger user ID
                $trip->id,
                auth()->user()->name
            );

            DB::commit();

            return response()->json([
                'message' => 'Trip started successfully.',
                'trip' => $trip
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Error starting the trip: ' . $e->getMessage()], 500);
        }
    }

    public function cancelTrip(Request $request, $tripId)
    {
        DB::beginTransaction();
        try {
            $trip = Trip::findOrFail($tripId);

            if (!auth()->user()->hasRole('driver')) {
                return response()->json(['message' => 'Unauthorized, not a driver.'], 403);
            }

            if ($trip->status !== 'accepted') {
                return response()->json(['message' => 'Trip cannot be canceled at this stage.'], 400);
            }

            $trip->status = 'cancelled';
            $trip->cancelled_by = 'driver';
            $trip->cancelled_at = now();
            $trip->save();

            TripHistory::create([
                'trip_id' => $trip->id,
                'user_id' => $trip->user_id,
            ]);

            $driverAvailability = DriverAvailability::where('driver_id', auth()->user()->id)->first();
            if ($driverAvailability) {
                $driverAvailability->is_available = true;
                $driverAvailability->save();
            }

            $this->firebase->storeTripInFirebase($trip->id, 'cancelled');

            // NOTIFICATION: Trip cancellation to driver (ALL devices)
            $this->FirebaseInstantNotificationService->sendTripCancelledByDriver(
                auth()->id(), // User ID instead of token
                $trip->id,
                'You'
            );

            // NOTIFICATION: Trip cancellation to passenger (ALL devices)
            $this->FirebaseInstantNotificationService->sendTripCancelledByDriver(
                $trip->user_id, // Passenger user ID
                $trip->id,
                'Driver'
            );

                 // NOTIFICATION: Refund if applicable
            // $wallet = Wallet::where('user_id', auth()->user()->id)->first();
            // $tripCost = $this->tripCostService->calculateTripCost($trip->vehicle_type_id, $trip->estimated_fare);

            // Check if deduction was made and refund if needed
            // $deductionTransaction = $wallet->transactions()
            //     ->where('description', 'like', '%Trip start deduction for Trip ID: ' . $trip->id . '%')
            //     ->first();

            // if ($deductionTransaction) {
            //     $wallet->balance += $tripCost;
            //     $wallet->transactions()->create([
            //         'amount' => $tripCost,
            //         'transaction_type' => 'refund',
            //         'description' => 'Refund for cancelled Trip ID: ' . $trip->id,
            //     ]);
            //     $wallet->save();
            //     $amountRefunded = $this->currencyService->convertFromUSD($tripCost, $wallet->user->country->code);

            //     $this->FirebaseInstantNotificationService->sendTripCancellationRefund(
            //         auth()->id(), // User ID instead of token
            //         $trip->id,
            //         $tripCost
            //     );
            // }

            DB::commit();

            return response()->json([
                'message' => 'Trip cancelled successfully.',
                'trip' => $trip
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Error canceling the trip: ' . $e->getMessage()], 500);
        }
    }



    public function endTrip(Request $request, $tripId)
    {

        DB::beginTransaction();

        try {
            $trip = Trip::findOrFail($tripId);

            if (!auth()->user()->hasRole('driver')) {
                return response()->json(['message' => 'Unauthorized, not a driver.'], 403);
            }

            if ($trip->status !== 'in_progress') {
                return response()->json(['message' => 'Trip cannot be ended at this stage.'], 400);
            }

            $finalFare = $trip->estimated_fare;
            $trip->status = 'completed';
            $trip->completed_at = Carbon::now();
            $trip->final_fare = $finalFare;
            $trip->save();

            TripHistory::create([
                'trip_id' => $trip->id,
                'user_id' => $trip->user_id,
            ]);

            $driverAvailability = DriverAvailability::where('driver_id', auth()->user()->id)->first();
            if ($driverAvailability) {
                $driverAvailability->is_available = true;
                $driverAvailability->save();
            }

            $this->firebase->storeTripInFirebase($trip->id, 'completed');

            $driverEarnings = $finalFare * 0.8; // 80% to driver, 20% to platform
            $user = auth()->user()->load('country');

            $finalFareInDefaultCurrency = $this->currencyService->convertFromUSD($finalFare, $user->country->code);
            $finalFare = round($finalFareInDefaultCurrency, 2);

            $this->FirebaseInstantNotificationService->sendTripCompletedToDriver(
                auth()->id(), // User ID instead of token
                $trip->id,
                $finalFare,
                $driverEarnings
            );

            // NOTIFICATION: Trip completion to passenger (ALL devices)
            $this->FirebaseInstantNotificationService->sendTripCompletedToPassenger(
                $trip->user_id, // Passenger user ID
                $trip->id,
                $finalFare,
                auth()->user()->name
            );

            $trip->estimated_fare = $finalFare;
            $trip->final_fare = $finalFare;

            DB::commit();

            return response()->json([
                'message' => 'Trip ended successfully.',
                'trip' => $trip,
            ]);
        } catch (\Exception $e) {
            \DB::rollBack();
            return response()->json(['message' => 'Error ending the trip: ' . $e->getMessage()], 500);
        }
    }

public function getDriverTrip(Request $request, $tripId)
{
    try {
        $trip = Trip::where('id', $tripId)
            ->where('driver_id', auth()->id())
            ->first();

        if (!$trip) {
            return response()->json([
                'message' => 'Trip not found or not assigned to the driver.'
            ], 404);
        }
        $trip->estimated_fare = $this->currencyService->convertFromUSD($trip->estimated_fare, auth()->user()->country->code);
        $trip->final_fare = $this->currencyService->convertFromUSD($trip->final_fare, auth()->user()->country->code);

        $user = User::find($trip->user_id);

        return response()->json([
            'message' => 'Trip fetched successfully.',
            'trip' => $trip,
            'user' => $user ? [
                'name' => $user->name,
                'phone' => $user->phone,
                'email' => $user->email,
            ] : null
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'message' => 'Error fetching the trip: ' . $e->getMessage()
        ], 500);
    }
}


    public function goOnline(Request $request)
    {
        try {
            $user = auth()->user();

            if (!$user->hasRole('driver')) {
                return response()->json(['message' => 'Unauthorized, not a driver.'], 403);
            }

            // Set user online
            $user->is_online = true;
            $user->save();

            // Check if driver has an active trip
            $activeTrip = Trip::where('driver_id', $user->id)
                ->whereIn('status', ['accepted', 'in_progress'])
                ->first();

            $driverAvailability = DriverAvailability::firstOrCreate(
                ['driver_id' => $user->id],
                ['is_available' => true]
            );

            // If driver has an active trip, they are online but not available
            $driverAvailability->is_available = $activeTrip ? false : true;
            $driverAvailability->save();

            return response()->json([
                'message' => 'Driver is now online.',
                'is_online' => $user->is_online,
                'is_available' => $driverAvailability->is_available
            ]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Error setting online status: ' . $e->getMessage()], 500);
        }
    }

    public function goOffline(Request $request)
    {
        try {
            $user = auth()->user();

            if (!$user->hasRole('driver')) {
                return response()->json(['message' => 'Unauthorized, not a driver.'], 403);
            }

            $user->is_online = false;
            $user->save();

            // Update driver availability
            $driverAvailability = DriverAvailability::where('driver_id', $user->id)->first();
            if ($driverAvailability) {
                $driverAvailability->is_available = false;
                $driverAvailability->save();
            }

            return response()->json([
                'message' => 'Driver is now offline.',
                'is_online' => $user->is_online,
                'is_available' => false
            ]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Error setting offline status: ' . $e->getMessage()], 500);
        }
    }

    public function getDriverStatus(Request $request)
    {

        try {
            $user = auth()->user();

            if (!$user->hasRole('driver')) {
                return response()->json(['message' => 'Unauthorized, not a driver.'], 403);
            }

            // Load related models
            $user->load('driverProfile.subscription', 'driverAvailability');

            // Check if driver has an active subscription
            $hasActiveSubscription = false;
            if ($user->driverProfile && $user->driverProfile->subscription) {
                $hasActiveSubscription = $user->driverProfile->subscription->isActive();
            }

            return response()->json([
                'message' => 'Driver status fetched successfully.',
                'status' => [
                    'is_online' => $user->is_online ?? false,
                    'is_available' => $user->driverAvailability->is_available ?? false,
                    'registration_complete' => $user->driverProfile->registration_complete ?? false,
                    'is_driver_verified' => $user->driverProfile->is_driver_verified ?? false,
                    'has_active_subscription' => $hasActiveSubscription,
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error fetching driver status: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getDailySummary(Request $request)
    {
        try {
            $user = auth()->user();

            if (!$user->hasRole('driver')) {
                return response()->json(['message' => 'Unauthorized, not a driver.'], 403);
            }

            $todayStart = now()->startOfDay();
            $todayEnd   = now()->endOfDay();

            $trips = \App\Models\Trip::where('driver_id', $user->id)
                ->whereBetween('started_at', [$todayStart, $todayEnd])
                ->where('status', 'completed')
                ->get();

            $tripCount = $trips->count();

            // Total working minutes across all trips
            $totalWorkingMinutes = $trips->sum(function ($trip) {
                if ($trip->started_at && $trip->completed_at) {
                    return $trip->completed_at->diffInMinutes($trip->started_at);
                }
                return 0;
            });

            // Format working time
            $workingHours = floor($totalWorkingMinutes / 60);
            $workingMinutes = $totalWorkingMinutes % 60;
            $workingTimeFormatted = "{$workingHours}h {$workingMinutes}m";
            $workingTimeFormatted_ar = "{$workingHours}س {$workingMinutes}د";

            // Total money earned by the driver (assuming driver gets 80%)
            $earningsToday = $trips->sum('final_fare') * 0.8;

            // ✅ New: Total amount paid by users today (sum of estimated_fare)
            $totalFromUsersUSD = $trips->sum('estimated_fare');

            // Convert total user payments to local currency
            $totalFromUsers = $this->currencyService->convertFromUSD($totalFromUsersUSD, $user->country->code);

            // Wallet balance (converted to local currency)
            $walletBalanceUSD = \App\Models\Wallet::where('user_id', $user->id)->value('balance') ?? 0;
            $walletBalance = $this->currencyService->convertFromUSD($walletBalanceUSD, $user->country->code);

            return response()->json([
                'message' => 'Driver daily summary fetched successfully.',
                'summary' => [
                    'trips_count'             => $tripCount,
                    'working_time'            => $workingTimeFormatted,
                    'working_time_ar'         => $workingTimeFormatted_ar,
                    'earnings_today'          => number_format($earningsToday, 2, '.', ''),
                    'wallet_balance'          => number_format($walletBalance, 2, '.', ''),
                    // ✅ New field added here:
                    'total_from_users_today'  => number_format($totalFromUsers, 2, '.', '')
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => "Error: " . $e->getMessage()
            ], 500);
        }
    }


public function sendTripMessage(Request $request, $tripId)
{
    $trip = Trip::with(['driver', 'user'])->findOrFail($tripId);

    $titleEn = $request->input('title_en', 'Trip Update');
    $bodyEn  = $request->input('body_en', "Trip #{$trip->id} update");
    $titleAr = $request->input('title_ar', 'تحديث الرحلة');
    $bodyAr  = $request->input('body_ar', "رحلة رقم {$trip->id} تحديث");

    if (!$request->filled('body_en') && !$request->filled('body_ar')) {
        $bodyEn = "Driver arrived to the user for trip #{$trip->id}";
        $bodyAr = "وصل السائق إلى الراكب للرحلة رقم {$trip->id}";
    }

    $sentTo = [];

    // Send to driver if exists
    if ($trip->driver) {
        $this->FirebaseInstantNotificationService->sendToUser(
            $trip->driver->id,
            $titleEn,
            $bodyEn,
            $titleAr,
            $bodyAr,
            ['type' => 'trip_message', 'trip_id' => $trip->id]
        );
        $sentTo[] = 'driver';
    }

    // Send to passenger if exists
    if ($trip->user) {
        $this->FirebaseInstantNotificationService->sendToUser(
            $trip->user->id,
            $titleEn,
            $bodyEn,
            $titleAr,
            $bodyAr,
            ['type' => 'trip_message', 'trip_id' => $trip->id]
        );
        $sentTo[] = 'user';
    }

    return response()->json([
        'success' => count($sentTo) > 0,
        'message' => 'Message sent to: ' . implode(', ', $sentTo),
        'trip_id' => $trip->id,
    ]);
}


}
