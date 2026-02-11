<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class DriverSubscription extends Model
{
    use HasFactory;

    protected $fillable = [
        'driver_id',
        'subscription_id',
        'subscription_type',
        'start_date',
        'end_date',
        'amount',
        'status',
        'stripe_session_id',
        'stripe_payment_intent_id',
        'stripe_customer_id'
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    public function driver()
    {
        return $this->belongsTo(DriverProfile::class, 'driver_id');
    }

    public function subscription()
    {
        return $this->belongsTo(Subscription::class);
    }

    public function isActive()
    {
        return $this->status === 'Active' && !$this->isExpired();
    }

    public function isExpired()
    {
        // A subscription is expired if the end_date has passed
        // Since end_date is a date (not datetime), we compare dates, not datetimes
        // This means a subscription with end_date = 2025-12-24 is active for the entire day of 2025-12-24
        $endDate = Carbon::parse($this->end_date)->endOfDay();
        return $endDate->isPast();
    }

    /**
     * Check if subscription will expire in X days
     */
    public function expiresInDays($days = 3)
    {
        $endDate = Carbon::parse($this->end_date);
        $today = Carbon::today();

        return $endDate->isFuture() && $today->diffInDays($endDate) <= $days;
    }

    /**
     * Get days remaining until expiration
     */
    public function getDaysRemainingAttribute()
    {
        $endDate = Carbon::parse($this->end_date);
        $today = Carbon::today();

        if ($endDate->isPast()) {
            return 0;
        }

        return $today->diffInDays($endDate);
    }
}
