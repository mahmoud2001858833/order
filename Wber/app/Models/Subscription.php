<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Subscription extends Model
{
    use HasFactory;

    protected $fillable = ['type', 'amount', 'duration_days'];


    public function driverSubscriptions()
    {
        return $this->hasMany(DriverSubscription::class);
    }
}
