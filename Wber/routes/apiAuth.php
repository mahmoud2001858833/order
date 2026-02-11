<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\User\Trip\UserTripController;
use App\Http\Controllers\Api\User\Trip\TripController;
use App\Http\Controllers\Api\User\Trip\VehicleTypeController;
use App\Http\Controllers\Api\User\Trip\DriverLocationController;
use App\Http\Controllers\Api\User\Trip\TripPaymentController;
use App\Http\Controllers\Api\Driver\Trip\DriverTripController;
use App\Http\Controllers\Api\Driver\{
    DriverAuthController,
    DriverProfileController,
    SubscriptionController,
};
use App\Http\Controllers\Api\User\{
    LocationController,
    UserProfileController,
    UserLocationController,
    UserAuthController
};
use App\Http\Controllers\Api\Shared\{
    TripReviewController,
    TripController as SharedTripController
};
use App\Http\Controllers\Api\Shared\PaymentController;
use App\Http\Controllers\Api\Driver\CliqController;

Route::get('countries', [UserAuthController::class, 'getCountries']);
Route::prefix('user')->group(function () {
    Route::post('register', [UserAuthController::class, 'register']);
    Route::post('login', [UserAuthController::class, 'login']);
    Route::post('verify-otp', [UserAuthController::class, 'verifyOTP']);
    Route::post('forget-password', [UserAuthController::class, 'forgetPassword']);
    Route::post('resend-otp', [UserAuthController::class, 'resendOTP']);
    Route::post('reset-password', [UserAuthController::class, 'resetPassword']);
});

    Route::get('get-car-type', [DriverAuthController::class, 'getCarType']);

        Route::get('checkout/url', [PaymentController::class, 'initiate']);
Route::prefix('driver')->group(function () {
    Route::post('register', [DriverAuthController::class, 'register']);
    Route::post('login', [DriverAuthController::class, 'login']);
    Route::post('verify-otp', [DriverAuthController::class, 'verifyOTP']);
    Route::post('forget-password', [DriverAuthController::class, 'forgetPassword']);
    Route::post('resend-otp', [DriverAuthController::class, 'resendOTP']);
    Route::post('reset-password', [DriverAuthController::class, 'resetPassword']);
});


Route::middleware(['auth:sanctum', 'role:user'])->prefix('user')->group(function () {
    Route::post('logout', [UserAuthController::class, 'logout']);
    Route::post('/location/update', [LocationController::class, 'store']);
    Route::post('/trip-reviews', [TripReviewController::class, 'store']);
    Route::get('get/{id}', [DriverProfileController::class, 'getDriverById']);

    Route::delete('delete', [UserProfileController::class, 'destroy']);
    Route::post("update", [UserProfileController::class, "update"]);
     Route::put('password', [UserProfileController::class, 'updatePassword']);

    Route::prefix('trip')->group(function () {
        Route::post('vehicle-types', [VehicleTypeController::class, 'fetchVehicleTypes']);
        Route::post('request-trip', [TripController::class, 'requestTrip']);
        Route::post('resend-trip-notifications', [TripController::class, 'resendTripNotifications']);
        Route::get('{tripId}', [TripController::class, 'getTripAndDriverInfo']);
        Route::get('drivers/nearby', [DriverLocationController::class, 'getNearbyDriversByGeohash']);
        Route::post('cancel/{tripId}', [TripController::class, 'cancelTrip']);
        Route::get('driver/{tripId}', [TripController::class, 'getDriverByTripId']);

        // Trip payment routes (Stripe)
        Route::post('payment/create-session', [TripPaymentController::class, 'createCheckoutSession']);
        Route::get('payment/success', [TripPaymentController::class, 'success']);
    });

    Route::post('/update-location', [UserLocationController::class, 'updateLocation']);
    Route::post('/online-status', [UserLocationController::class, 'updateOnlineStatus']);

});

Route::middleware(['auth:sanctum', 'role:driver'])->prefix('driver')->group(function () {
    Route::post('complete-registration', [DriverAuthController::class, 'completeRegistration']);
    Route::post('logout', [DriverAuthController::class, 'logout']);
    Route::post('/trip-reviews', [TripReviewController::class, 'store']);
    Route::get('get/{id}', [DriverProfileController::class, 'getDriverById']);
    Route::delete('delete', [DriverProfileController::class, 'destroy']);
    Route::post("update", [DriverProfileController::class, "update"]);
    Route::put('password', [DriverProfileController::class, 'updatePassword']);
    Route::get('status', [DriverTripController::class, 'getDriverStatus']);
    Route::put('go-online', [DriverTripController::class, 'goOnline']);
    Route::put('go-offline', [DriverTripController::class, 'goOffline']);
    Route::get('summary', [DriverTripController::class, 'getDailySummary']);
    Route::post('message/{tripId}', [DriverTripController::class, 'sendTripMessage']);
    Route::get('/cliqs', [CliqController::class, 'index']);
    Route::get('/subscription/active', [SubscriptionController::class, 'activeSubscription']);
    Route::get('/subscription/all', [SubscriptionController::class, 'allSubscriptions']);
    Route::get('/subscription/plans', [SubscriptionController::class, 'getAvailablePlans']);
    Route::prefix('trip')->group(function () {
        Route::get('{tripId}', [DriverTripController::class, 'getDriverTrip']);
        Route::post('accept/{tripId}', [DriverTripController::class, 'acceptTrip']);
        Route::post('start/{tripId}', [DriverTripController::class, 'startTrip']);
        Route::post('end/{tripId}', [DriverTripController::class, 'endTrip']);
        Route::post('cancel/{tripId}', [DriverTripController::class, 'cancelTrip']);
        Route::get('check-trip-status', [SharedTripController::class, 'checkTripStatus']);

    });



    Route::post('subscription/pay', [SubscriptionController::class, 'createCheckoutSession']);
    Route::get('subscription/success', [SubscriptionController::class, 'success']);
    // Fallback verify endpoint if webhook didn't fire. Frontend should call this with Stripe session_id.
    Route::post('subscription/verify', [SubscriptionController::class, 'verify']);
});

// Stripe webhooks (must be outside auth middleware - Stripe calls these directly)
Route::post('driver/subscription/webhook', [SubscriptionController::class, 'handleWebhook']);
Route::post('user/trip/payment/webhook', [TripPaymentController::class, 'handleWebhook']);
