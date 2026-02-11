<?php

namespace App\Http\Controllers\Api\User\Trip;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Services\Location\GeohashService;
use App\Services\Trip\DriverService;
use Illuminate\Support\Facades\Validator;

class DriverLocationController extends Controller
{
    protected $geohashService;
    protected $driverService;

    public function __construct(GeohashService $geohashService, DriverService $driverService)
    {
        $this->geohashService = $geohashService;
        $this->driverService = $driverService;
    }

    public function getNearbyDriversByGeohash(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'lat' => 'required|numeric',
            'lng' => 'required|numeric',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $drivers = $this->driverService->getNearbyDrivers(
            $request->lat,
            $request->lng,
            null // No vehicle type filter for general driver lookup
        );

        return response()->json([
            'status' => true,
            'drivers' => $drivers,
        ]);
    }
}