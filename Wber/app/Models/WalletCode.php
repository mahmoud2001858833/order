<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Support\Str;
use App\Models\User;

class WalletCode extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'balance',
        'status',
        'generated_by',
        'used_by',
        'used_at'
    ];

    protected $casts = [
        'balance' => 'decimal:2',
        'used_at' => 'datetime'
    ];

    public function generatedBy()
    {
        return $this->belongsTo(User::class, 'generated_by');
    }

    public function usedBy()
    {
        return $this->belongsTo(User::class, 'used_by');
    }


    public static function generateUniqueCode()
    {
        do {
            $firstDigit = rand(1, 9);
            $otherDigits = str_pad(rand(0, 999999999), 9, '0', STR_PAD_LEFT);
            $code = $firstDigit . $otherDigits;

            // Check if code exists
            $exists = self::where('code', $code)->exists();
        } while ($exists);

        return $code;
    }



    public function markAsUsed($userId)
    {
        $this->update([
            'status' => 'used',
            'used_by' => $userId,
            'used_at' => now()
        ]);
    }

    public function isUnused()
    {
        return $this->status === 'unused';
    }
}
