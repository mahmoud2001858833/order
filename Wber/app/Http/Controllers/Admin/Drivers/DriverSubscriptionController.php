<?php

namespace App\Http\Controllers\Admin\Drivers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\DriverProfile;
use App\Models\DriverSubscription;
use App\Models\Subscription;
use Illuminate\Support\Facades\Log;
use App\Services\AudiLogsService;
use Carbon\Carbon;

class DriverSubscriptionController extends Controller
{
    public function store(Request $request, $driverId)
    {
        try {
            $request->validate([
                'subscription_id' => 'required|exists:subscriptions,id',
                'start_date' => 'required|date',
            ]);

            $driverProfile = DriverProfile::findOrFail($driverId);
            $subscription = Subscription::findOrFail($request->subscription_id);

            // Calculate end date
            $startDate = Carbon::parse($request->start_date);
            $endDate = $startDate->copy()->addDays($subscription->duration_days);

            // Determine status
            $status = Carbon::now()->greaterThan($endDate) ? 'Expired' : 'Active';

            $driverSubscription = new DriverSubscription();
            $driverSubscription->driver_id = $driverProfile->id;
            $driverSubscription->subscription_id = $subscription->id;
            $driverSubscription->subscription_type = 'Monthly';
            $driverSubscription->start_date = $startDate->format('Y-m-d');
            $driverSubscription->end_date = $endDate->format('Y-m-d');
            $driverSubscription->amount = $subscription->amount;
            $driverSubscription->status = $status;
            $driverSubscription->save();

            $new = $driverSubscription->toArray();
            AudiLogsService::storeLog('create', 'DriverSubscription', $driverSubscription->id, null, $new);

            return response()->json([
                'success' => true,
                'message' => 'Subscription created successfully!',
                'data' => $driverSubscription->load('subscription'),
            ]);
        } catch (\Exception $e) {
            Log::error('Error creating driver subscription: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Failed to create subscription: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function update(Request $request, $driverId)
    {
        try {
            $request->validate([
                'subscription_id' => 'required|exists:subscriptions,id',
                'start_date' => 'required|date',
            ]);

            $driverProfile = DriverProfile::findOrFail($driverId);
            $subscription = Subscription::findOrFail($request->subscription_id);

            // Find existing subscription
            $driverSubscription = DriverSubscription::where('driver_id', $driverProfile->id)->first();

            if (!$driverSubscription) {
                // If no subscription exists, create one
                return $this->store($request, $driverId);
            }

            $old = $driverSubscription->toArray();

            // Calculate end date
            $startDate = Carbon::parse($request->start_date);
            $endDate = $startDate->copy()->addDays($subscription->duration_days);

            // Determine status
            $status = Carbon::now()->greaterThan($endDate) ? 'Expired' : 'Active';

            $driverSubscription->subscription_id = $subscription->id;
            $driverSubscription->subscription_type = 'Monthly';
            $driverSubscription->start_date = $startDate->format('Y-m-d');
            $driverSubscription->end_date = $endDate->format('Y-m-d');
            $driverSubscription->amount = $subscription->amount;
            $driverSubscription->status = $status;
            $driverSubscription->save();

            $new = $driverSubscription->fresh()->toArray();
            AudiLogsService::storeLog('update', 'DriverSubscription', $driverSubscription->id, $old, $new);

            return response()->json([
                'success' => true,
                'message' => 'Subscription updated successfully!',
                'data' => $driverSubscription->load('subscription'),
            ]);
        } catch (\Exception $e) {
            Log::error('Error updating driver subscription: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Failed to update subscription: ' . $e->getMessage(),
            ], 500);
        }
    }
}

