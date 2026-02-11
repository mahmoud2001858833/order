<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Services\Currency\CurrencyService;


class TripResource extends JsonResource
{

    public function toArray(Request $request): array
    {    
        $currencyService = app(CurrencyService::class);

        $currencyCode = $this->user && $this->user->country 
            ? $this->user->country->code 
            : 'JOD';

        
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'driver_id' => $this->driver_id,

            'pickup' => [
                'latitude' => $this->pickup_lat,
                'longitude' => $this->pickup_lng,
                'address' => $this->pickup_name,
            ],
            'dropoff' => [
                'latitude' => $this->dropoff_lat,
                'longitude' => $this->dropoff_lng,
                'address' => $this->dropoff_name,
            ],

            'driver_accept_lat' => $this->driver_accept_lat,
            'driver_accept_lng' => $this->driver_accept_lng,
            'status' => $this->status,
            'estimated_fare' => (float) number_format($currencyService->convertFromUSD($this->estimated_fare, $currencyCode), 2, '.', ''),

            'final_fare' => $this->final_fare,

            'payment_status' => $this->payment_status,

            'driver' => $this->driver ? [
                'id' => $this->driver->id,
                'name' => $this->driver->name,
                'phone' => $this->driver->phone,
                'avatar' => $this->driver->avatar 
                    ? asset("storage/" . $this->driver->avatar) 
                    : null,
                'driver_profile' => $this->driver->driverProfile ? [
                    'rating' => $this->driver->driverProfile->rating,
                    'vehicle' => $this->driver->driverProfile->vehicle ? [
                        'id' => $this->driver->driverProfile->vehicle->id,
                        'make' => $this->driver->driverProfile->vehicle->make,
                        'model' => $this->driver->driverProfile->vehicle->model,
                        'color' => $this->driver->driverProfile->vehicle->color,
                        'license_plate' => $this->driver->driverProfile->vehicle->license_plate,
                    ] : null,
                ] : null,
            ] : null,
        ];
    }
}
