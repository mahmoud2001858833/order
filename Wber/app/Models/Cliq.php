<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Cliq extends Model
{
    use HasFactory;

    protected $table = 'cliqs';

    protected $fillable = [
        'name',
        'phone',
        'display_name',
        'description',
        'is_active'
    ];

    protected $casts = [
        'is_active' => 'boolean'
    ];

    /**
     * Get active Cliq accounts
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Get by name
     */
    public static function getByName($name)
    {
        return static::where('name', $name)->first();
    }

    /**
     * Get by phone
     */
    public static function getByPhone($phone)
    {
        return static::where('phone', $phone)->first();
    }

    public static function getAccount()
    {
        return static::first();
    }

}
