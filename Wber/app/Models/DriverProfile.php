<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Vehicle\Vehicle;

class DriverProfile extends Model
{
    protected $fillable = [
        'user_id',
        'vehicle_id',  // Foreign key to Vehicle model
        'id_card_front',  // Front side of ID image
        'id_card_back',   // Back side of ID image
        'license_front',  // Front side of Driver's License image
        'license_back',   // Back side of Driver's License image
        'vehicle_license_front',  // Front side of Vehicle License image
        'vehicle_license_back',   // Back side of Vehicle License image
        'interior_front_seats',
        'interior_back_seats',
        'exterior_front_side',
        'exterior_back_side',
        'non_conviction_certificate', // شهادة عدم محكومية
        'is_driver_verified',
        'registration_complete',
        'verification_note',
        'vehicle_info',
        'rating',  // New rating field
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
    public function driver()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function vehicle()
    {
        return $this->hasOne(Vehicle::class, 'driver_profile_id', 'id');
    }

    public function subscription()
    {
        // Always return the latest subscription record for this driver.
        // We order by both start_date and id to avoid ambiguity when multiple
        // subscriptions share the same start_date (e.g. multiple renewals in one day).
        return $this->hasOne(DriverSubscription::class, 'driver_id', 'id')
            ->with('subscription')
            ->orderBy('start_date', 'desc')
            ->orderBy('id', 'desc');
    }
}
