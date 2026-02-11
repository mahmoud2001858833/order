<?php

namespace App\Services\Trip;

use App\Models\Trip;
use App\Models\Wallet;
use App\Models\WalletTransaction;
use App\Models\TripHistory;
use App\Models\DriverAvailability;
use App\Services\Firebase\FirebaseService;
use App\Services\Firebase\FirebaseInstantNotificationService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TripService
{
    protected $firebase;
    protected $firebaseNotificationService;

    public function __construct(
        FirebaseService $firebaseService,
        FirebaseInstantNotificationService $firebaseInstantNotificationService
    ) {
        $this->firebase = $firebaseService;
        $this->firebaseNotificationService = $firebaseInstantNotificationService;
    }

    public function createTrip(array $tripData)
    {
        return DB::transaction(function () use ($tripData) {
            $userId = Auth::id();
            $paymentMethod = $tripData['payment_method'] ?? 'cash';
            $estimatedFare = $tripData['estimated_fare'];
            $tripId = $tripData['trip_id'] ?? null;
            $originalFare = $tripData['original_fare'] ?? null;
            $discountAmount = $tripData['discount_amount'] ?? null;

            // Card payment with existing trip
            if ($paymentMethod === 'card' && $tripId) {
                $trip = $this->updateExistingTrip($tripId, $tripData, $userId);
            }
            // Wallet payment
            else if ($paymentMethod === 'wallet') {
                $trip = $this->createWalletTrip($tripData, $userId);
            }
            // Cash payment
            else {
                $trip = $this->createCashTrip($tripData, $userId);
            }

            // Create trip details
            if ($trip) {
                $trip->tripDetails()->create([
                    'distance_meters' => $tripData['distance_meters'] ?? null,
                    'distance_km' => $tripData['distance_km'] ?? null,
                    'distance_text' => $tripData['distance_text'] ?? null,
                    'duration_seconds' => $tripData['duration_seconds'] ?? null,
                    'duration_min' => $tripData['duration_min'] ?? null,
                    'duration_text' => $tripData['duration_text'] ?? null,
                ]);

                $this->firebase->storeTripInFirebase($trip->id, 'pending');
            }

            return $trip;
        });
    }

    private function updateExistingTrip($tripId, array $tripData, $userId)
    {
        $trip = Trip::find($tripId);

        if (!$trip) {
            throw new \Exception("Trip not found for card payment");
        }

        if ($trip->user_id !== $userId) {
            throw new \Exception("Unauthorized access to trip");
        }

        $trip->update([
            'pickup_lat' => $tripData['start_latitude'],
            'pickup_lng' => $tripData['start_longitude'],
            'dropoff_lat' => $tripData['end_latitude'],
            'dropoff_lng' => $tripData['end_longitude'],
            'pickup_name' => $tripData['pickup_name'],
            'dropoff_name' => $tripData['dropoff_name'],
            'vehicle_type_id' => $tripData['vehicle_type_id'] ?? null,
            'original_fare' => $tripData['original_fare'] ?? null,
            'discount_amount' => $tripData['discount_amount'] ?? null,
            'coupon_id' => $tripData['coupon_id'] ?? null,
        ]);

        Log::info("Trip updated for card payment: " . $trip->id);
        return $trip;
    }

    private function createWalletTrip(array $tripData, $userId)
    {
        $estimatedFare = $tripData['estimated_fare'];
        $wallet = Auth::user()->wallet()->firstOrCreate([], ['balance' => 0]);

        if ($wallet->balance < $estimatedFare) {
            throw new \Exception('Insufficient wallet balance');
        }

        $trip = Trip::create([
            'user_id' => $userId,
            'pickup_lat' => $tripData['start_latitude'],
            'pickup_lng' => $tripData['start_longitude'],
            'dropoff_lat' => $tripData['end_latitude'],
            'dropoff_lng' => $tripData['end_longitude'],
            'pickup_name' => $tripData['pickup_name'],
            'dropoff_name' => $tripData['dropoff_name'],
            'estimated_fare' => $estimatedFare,
            'vehicle_type_id' => $tripData['vehicle_type_id'] ?? null,
            'payment_method' => 'wallet',
            'payment_status' => 'pending',
            'status' => 'pending',
            'original_fare' => $tripData['original_fare'] ?? null,
            'discount_amount' => $tripData['discount_amount'] ?? null,
            'coupon_id' => $tripData['coupon_id'] ?? null,
        ]);

        $this->processWalletPayment($trip);
        Log::info("New trip created for wallet payment: " . $trip->id);

        return $trip;
    }

    private function createCashTrip(array $tripData, $userId)
    {
        $trip = Trip::create([
            'user_id' => $userId,
            'pickup_lat' => $tripData['start_latitude'],
            'pickup_lng' => $tripData['start_longitude'],
            'dropoff_lat' => $tripData['end_latitude'],
            'dropoff_lng' => $tripData['end_longitude'],
            'pickup_name' => $tripData['pickup_name'],
            'dropoff_name' => $tripData['dropoff_name'],
            'estimated_fare' => $tripData['estimated_fare'],
            'vehicle_type_id' => $tripData['vehicle_type_id'] ?? null,
            'payment_method' => $tripData['payment_method'] ?? 'cash',
            'payment_status' => 'pending',
            'status' => 'pending',
            'original_fare' => $tripData['original_fare'] ?? null,
            'discount_amount' => $tripData['discount_amount'] ?? null,
            'coupon_id' => $tripData['coupon_id'] ?? null,
        ]);

        Log::info("New trip created for cash payment: " . $trip->id);
        return $trip;
    }

    private function processWalletPayment(Trip $trip)
    {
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

        Log::info("Wallet payment processed for trip: " . $trip->id);
    }

    public function cancelTrip(Trip $trip, array $cancelData)
    {
        return DB::transaction(function () use ($trip, $cancelData) {
            $oldStatus = $trip->status;

            // Refund wallet if payment was via wallet and paid
            if ($trip->payment_method === 'wallet' && $trip->payment_status === 'paid') {
                $this->processWalletRefund($trip);
            }

            $trip->update([
                'status' => 'cancelled',
                'cancelled_by' => 'user',
                'cancel_reason_id' => $cancelData['cancel_reason_id'],
                'cancel_reason_note' => $cancelData['cancel_reason_note'] ?? null,
                'cancelled_at' => now(),
            ]);

            TripHistory::create([
                'trip_id' => $trip->id,
                'user_id' => Auth::id(),
            ]);

            if ($oldStatus === 'accepted' && $trip->driver_id) {
                $this->handleDriverCancellation($trip);
            }
            $this->firebase->storeTripInFirebase($trip->id, 'cancelled');
        if ($trip->driver_id) {

            $this->firebaseNotificationService->sendTripCancelledByUser(
                $trip->driver_id,
                $trip->id,
                Auth::user()->name
            );
        }

            return $trip;
        });
    }

    private function processWalletRefund(Trip $trip)
    {
        $wallet = Auth::user()->wallet()->firstOrCreate([], ['balance' => 0]);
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

        Log::info("Refunded wallet for cancelled trip: " . $trip->id);
    }

    private function handleDriverCancellation(Trip $trip)
    {
        $driverAvailability = DriverAvailability::where('driver_id', $trip->driver_id)->first();
        if ($driverAvailability) {
            $driverAvailability->update(['is_available' => true]);
        }
        if ($trip->driver_id) {
                // Send cancellation notification to driver
                $this->firebaseNotificationService->sendTripCancelledByUser(
                    $trip->driver_id,
                    $trip->id,
                    Auth::user()->name
                );
        }
    }

    public function cancelPendingTrips($userId)
    {
        $pendingTrip = Trip::where('user_id', $userId)
            ->where('status', 'pending')
            ->orderBy('id', 'desc')
            ->first();

        if ($pendingTrip) {
            if ($pendingTrip->payment_method === 'wallet' && $pendingTrip->payment_status === 'paid') {
                $this->processWalletRefund($pendingTrip);
            }

            $pendingTrip->update([
                'status' => 'cancelled',
                'cancelled_by' => 'user',
                'cancelled_at' => now(),
            ]);

            Log::info("Cancelled the previous pending trip with ID: " . $pendingTrip->id);
        }
    }
}
