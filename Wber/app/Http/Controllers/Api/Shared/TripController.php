<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Trip;
use Illuminate\Support\Facades\Auth;

class TripController extends Controller
{
        public function checkTripStatus()
    {
        $user = Auth::user();

        // Check as passenger
        $trip = Trip::where('user_id', $user->id)
            ->whereIn('status', ['accepted', 'in_progress'])
            ->first();

        // Check as driver if no passenger trip found
        if (!$trip) {
            $trip = Trip::where('driver_id', $user->id)
                ->whereIn('status', ['accepted', 'in_progress'])
                ->first();
        }

        if ($trip) {
            return response()->json([
                'is_on_trip' => true,
                'trip_id' => $trip->id,
                'role' => $trip->driver_id == $user->id ? 'driver' : 'passenger',
            ]);
        }

        return response()->json([
            'is_on_trip' => false,
            'message' => 'No active trip found.'
        ]);
    }
}
