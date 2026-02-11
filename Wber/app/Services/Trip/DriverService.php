<?php

namespace App\Services\Trip;

use App\Models\DriverProfile;
use App\Models\Vehicle\Vehicle;
use App\Models\DriverAvailability;
use App\Models\DriverSubscription;
use App\Services\Location\GeohashService;
use App\Services\Firebase\FirebaseService;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class DriverService
{
    protected $geohashService;
    protected $firebase;

    public function __construct(GeohashService $geohashService, FirebaseService $firebaseService)
    {
        $this->geohashService = $geohashService;
        $this->firebase = $firebaseService;
    }

    public function getNearbyDrivers($userLat, $userLong, $vehicleTypeId)
    {
        $userGeohash = $this->geohashService->encode($userLat, $userLong, 6);
        $firebaseDrivers = $this->firebase->getDriversByGeohashPrefix($userGeohash);

        if (empty($firebaseDrivers)) {
            Log::info("No drivers found for geohash: " . $userGeohash);
            return [];
        }

        $availableDrivers = [];
        foreach ($firebaseDrivers as $driverId => $driverData) {
            if ($this->isValidDriver($driverId, $driverData, $vehicleTypeId)) {
                $availableDrivers[] = [
                    'driver_id' => $driverId,
                    'geohash' => $driverData['geohash'],
                    'lat' => $driverData['lat'],
                    'long' => $driverData['long']
                ];
            }
        }

        Log::info("Found " . count($availableDrivers) . " available drivers for geohash: " . $userGeohash);
        return $availableDrivers;
    }

    private function isValidDriver($driverId, $driverData, $vehicleTypeId)
    {
        $nullVehicleType = false;
        $driverProfile = DriverProfile::where('user_id', $driverId)->first();

        if (!$driverProfile) {
            Log::info("Driver {$driverId} found in Firebase but not in database. Removing from Firebase.");
            $this->firebase->deleteDriverRecord($driverId);
            return false;
        }

        if (!$driverProfile->driver) {
            Log::info("Driver profile {$driverId} has no associated driver record.");
            return false;
        }

        $vehicle = Vehicle::where('driver_profile_id', $driverProfile->id)->first();
        if (!$vehicle) {
            Log::info("Driver {$driverId} has no vehicle. Removing from Firebase.");
            $this->firebase->deleteDriverRecord($driverId);
            return false;
        }

        if ($vehicleTypeId === null) {
           $nullVehicleType = true;
        }
        return isset($driverData['geohash'], $driverData['lat'], $driverData['long']) &&
               $driverProfile->is_driver_verified &&
               $driverProfile->driver->is_online &&
               $this->isDriverAvailable($driverId) &&
               $this->hasActiveSubscription($driverProfile) &&
               ( $nullVehicleType ||  $vehicle->vehicle_type_id == $vehicleTypeId);
    }

    private function isDriverAvailable($driverId)
    {
        $driverAvailability = DriverAvailability::where('driver_id', $driverId)->first();
        Log::info("Driver {$driverId} availability: " . ($driverAvailability ? ($driverAvailability->is_available ? 'available' : 'not available') : 'no record'));
        return !$driverAvailability || $driverAvailability->is_available;
    }

    /**
     * Check if driver has an active subscription
     * Always gets the LATEST subscription record to avoid stale data issues
     *
     * @param DriverProfile $driverProfile
     * @return bool
     */
    private function hasActiveSubscription($driverProfile)
    {
        // CRITICAL: Always query fresh from database (don't use relation which might be cached)
        // Order by both created_at DESC, start_date DESC, and id DESC to ensure we get the absolute latest subscription
        // This handles cases where multiple subscriptions exist (e.g., old expired + new active)
        $subscription = DriverSubscription::where('driver_id', $driverProfile->id)
            ->orderBy('created_at', 'desc')  // Most recently created first
            ->orderBy('start_date', 'desc')   // Then by start date
            ->orderBy('id', 'desc')           // Finally by ID (highest = newest)
            ->first();

        if (!$subscription) {
            Log::info("Driver {$driverProfile->user_id} has no subscription. Skipping notification.");
            return false;
        }

        // Refresh the model to ensure we have the latest data (in case it was just updated in a transaction)
        try {
            $subscription->refresh();
        } catch (\Exception $e) {
            // If refresh fails (e.g., record was deleted), log and return false
            Log::warning("Could not refresh subscription for driver {$driverProfile->user_id}: " . $e->getMessage());
        }

        // Use the model method to check if subscription is active
        // This checks both status === 'Active' AND end_date is not in the past
        if (!$subscription->isActive()) {
            Log::info("Driver {$driverProfile->user_id} subscription is not active. Status: {$subscription->status}, End Date: {$subscription->end_date}, Subscription ID: {$subscription->id}, Created: {$subscription->created_at}. Skipping notification.");
            return false;
        }

        Log::info("Driver {$driverProfile->user_id} has active subscription. Status: {$subscription->status}, End Date: {$subscription->end_date}, Subscription ID: {$subscription->id}, Created: {$subscription->created_at}");
        return true;
    }
}
