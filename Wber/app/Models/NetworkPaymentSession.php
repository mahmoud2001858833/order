<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NetworkPaymentSession extends Model
{
      protected $fillable = [
        'order_ref',
        'session_id',
        'success_indicator',
        'status',
        'amount',
        'currency',
        'user_id',
        'metadata',
    ];
        
    protected $casts = [
        'amount' => 'decimal:3',
        'metadata' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(\App\Models\User::class);
    }

    public function paymentTransaction()
    {
        return $this->hasOne(\App\Models\PaymentTransaction::class, 'network_payment_session_id');
    }
}
