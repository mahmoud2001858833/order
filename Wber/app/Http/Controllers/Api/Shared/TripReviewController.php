<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\Api\TripReviewRequest;
use App\Models\TripReview;
use App\Models\Trip;
use Illuminate\Support\Facades\Auth;
use App\Http\Resources\Shared\TripsReviewsResource;

class TripReviewController extends Controller
{
    public function show(Request $request, $tripId)
    {
        $trip = Trip::findOrFail($tripId);

        $reviews = Auth::user()
            ->tripReviews()
            ->where('trip_id', $trip->id)
            ->with(['user', 'trip'])
            ->get();

        return TripsReviewsResource::collection($reviews);
    }
   public function store(TripReviewRequest $request, $tripId)
{
    $trip = Trip::findOrFail($tripId);
    $user = Auth::user();
    $data = $request->validated();

    if (!isset($data['rating'])) {
        return response()->json(['message' => 'Invalid data'], 400);
    }

    // Create the review
    $review = TripReview::create([
        'trip_id'   => $trip->id,
        'user_id'   => $user->id,
        'is_driver' => $user->hasRole('user') ? 0 : 1,
        'comment'   => $data['comment'] ?? null,
        'rating'    => $data['rating'],
    ]);

    // 👉 If reviewer is a passenger, update the driver's profile rating
    if ($user->hasRole('user')) {
        $driverProfile = \App\Models\DriverProfile::where('user_id', $trip->driver_id)->first();

        if ($driverProfile) {
            $avgRating = TripReview::where('is_driver', 0) // passenger reviews only
                ->whereHas('trip', function ($q) use ($driverProfile) {
                    $q->where('driver_id', $driverProfile->user_id);
                })
                ->avg('rating');

                $driverProfile->update(['rating' => $avgRating]);
        }

        // Also update passenger's note on trip details
        $trip->tripDetails()->update([
            'user_note' => $data['comment'],
        ]);
    } else {
        // If reviewer is a driver, update driver's note
        $trip->tripDetails()->update([
            'driver_note' => $data['comment'],
        ]);
    }

    return response()->json([
        'message' => 'Thank you for your feedback!',
        'data'    => $review,
    ], 201);
}



}
