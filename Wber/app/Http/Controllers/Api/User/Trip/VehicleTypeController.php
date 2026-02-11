<?php

namespace App\Http\Controllers\Api\User\Trip;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Vehicle\VehicleType;
use App\Services\Trip\VehicleTypeService;
use App\Services\Location\DistanceService;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Auth;

class VehicleTypeController extends Controller
{
    protected $vehicleTypeService;
    protected $distanceService;

    public function __construct(VehicleTypeService $vehicleTypeService, DistanceService $distanceService)
    {
        $this->vehicleTypeService = $vehicleTypeService;
        $this->distanceService = $distanceService;
    }

    public function fetchVehicleTypes(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'start_latitude' => 'required|numeric|between:-90,90',
            'start_longitude' => 'required|numeric|between:-180,180',
            'end_latitude' => 'required|numeric|between:-90,90',
            'end_longitude' => 'required|numeric|between:-180,180',
            'promo_code' => 'nullable|string',
            'ETA' => 'nullable|integer|min:1',
            'distance_km' => 'nullable|numeric|min:0',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $startLat = $request->start_latitude;
        $startLong = $request->start_longitude;
        $endLat = $request->end_latitude;
        $endLong = $request->end_longitude;

        if (!$startLat || !$startLong || !$endLat || !$endLong) {
            return response()->json([
                'message' => 'Start and end locations (latitude and longitude) are required.',
            ], 400);
        }

        $distance = $request->distance_km ?? $this->calculateDistance($startLat, $startLong, $endLat, $endLong);
        $eta = $request->ETA ?? 1;

        $vehicleTypes = VehicleType::where('is_active', true)
            ->get([
                'id',
                'name',
                'icon_url',
                'start_fare',
                'day_per_km_rate',
                'night_per_km_rate',
                'day_per_minute_rate',
                'night_per_minute_rate'
            ]);

        $user = $request->user() ?? Auth::user();
        $processedVehicleTypes = $this->vehicleTypeService->calculateVehicleTypePrices(
            $vehicleTypes,
            $distance,
            $eta,
            $request->promo_code,
            $user
        );
        $totalPriceUsd = 0;
        $totalPrice = 0;
        $count = count($processedVehicleTypes);

        foreach ($processedVehicleTypes as $type) {
            $totalPriceUsd += $type['price_USD'] ?? 0; // Assuming your calculateVehicleTypePrices returns 'price'
            $totalPrice += $type['price'] ?? 0;

        }
        $avgPriceUsd = $count > 0 ? round($totalPriceUsd / $count, 2) : 0;
        $avgPrice = $count > 0 ? round($totalPrice / $count, 2) : 0;

        return response()->json([
            'status' => true,
            'vehicle_types' => $processedVehicleTypes,
            'average_price_usd' => $avgPriceUsd,
            'average_price' => $avgPrice
        ]);
    }

    protected function calculateDistance($startLat, $startLong, $endLat, $endLong)
    {
        $earthRadius = 6371;

        $latDiff = deg2rad($endLat - $startLat);
        $longDiff = deg2rad($endLong - $startLong);

        $a = sin($latDiff / 2) * sin($latDiff / 2) +
            cos(deg2rad($startLat)) * cos(deg2rad($endLat)) *
            sin($longDiff / 2) * sin($longDiff / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return $earthRadius * $c;
    }
}
