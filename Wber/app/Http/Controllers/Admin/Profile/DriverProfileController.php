<?php
namespace App\Http\Controllers\Admin\Profile;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\DriverProfile;
use App\Models\User;
use App\Services\AudiLogsService;
use App\Services\Firebase\FirebaseService;
use App\Services\Firebase\FirebaseInstantNotificationService;
use Illuminate\Support\Facades\Log;

class DriverProfileController extends Controller
{
    protected FirebaseService $firebase;
    protected FirebaseInstantNotificationService $firebaseNotification;

    public function __construct(FirebaseService $firebase, FirebaseInstantNotificationService $firebaseNotification)
    {
        $this->firebase = $firebase;
        $this->firebaseNotification = $firebaseNotification;
    }

public function verify(Request $request, $id)
{
    $request->validate([
        'is_driver_verified' => 'required|boolean',
        'verification_note' => 'nullable|string',
    ]);

    $user = User::findOrFail($id);

    if (!$user->hasRole('driver') || !$user->driverProfile) {
        return back()->withErrors(['driver' => 'Driver profile not found.']);
    }

    $old = $user->driverProfile->toArray();

    // Update the verification status and note
    $user->driverProfile->update([
        'is_driver_verified' => $request->is_driver_verified,
        'verification_note' => $request->verification_note,
    ]);

    $now = $user->driverProfile->toArray();

    // If the driver is verified, initialize their record in Firebase
    if ($request->is_driver_verified) {
        $this->firebase->initializeDriverRecord($user->id);
        if($user->is_online && !$user->trips()->where('status', ['accepted','in_progress'])->exists()){
          $user->driverAvailability()->updateOrCreate(
              ['driver_id' => $user->id],
              ['is_available' => true]
          );
        }
        
        // Use the relationship as a method (with parentheses) to access create()
        $user->notifications()->create([
            'sender_id' => auth()->id(),
            'user_id' => $user->id,
            'title_en' => 'Driver Verified',
            'title_ar' => 'تم التحقق من السائق',
            'body_en' => 'Your driver profile has been verified. You can now start accepting rides.',
            'body_ar' => 'تم التحقق من ملف السائق الخاص بك. يمكنك الآن البدء في قبول الرحلات.',
        ]);

        $this->firebaseNotification->sendDriverVerifiedNotification($user->id, $user->name);

    } else {

        $this->firebase->deleteDriverRecord($user->id);

        $user->driverAvailability()->updateOrCreate(
            ['driver_id' => $user->id],
            ['is_available' => false]
        );

        // Use the relationship as a method (with parentheses) to access create()
        $user->notifications()->create([
            'sender_id' => auth()->id(),
            'user_id' => $user->id,
            'title_en' => 'Driver Unverified',
            'title_ar' => 'تم إلغاء التحقق من السائق',
            'body_en' => 'Your driver profile verification has been revoked. Please contact support for more information.',
            'body_ar' => 'تم إلغاء التحقق من ملف السائق الخاص بك. يرجى الاتصال بالدعم لمزيد من المعلومات.',
        ]);

        $this->firebaseNotification->sendDriverUnverifiedNotification($user->id, $user->name);
    }

    // Log the update to the driver profile
    AudiLogsService::storeLog('update', 'profile->driverProfile', $user->driverProfile->id, $old, $now);

    return back()->with('status', 'Driver verification updated successfully.');
}


}
