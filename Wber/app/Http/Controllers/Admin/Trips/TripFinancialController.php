<?php

namespace App\Http\Controllers\Admin\Trips;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Yajra\DataTables\DataTables;
use App\Models\Trip;

class TripFinancialController extends Controller
{

    public function index(Request $request)
    {
        return view('admin.trips.financial');
    }

    public function getTripFinancialData(Request $request)
    {
        $trips = Trip::with(['driver', 'user', 'coupon'])
            ->whereIn('status', ['completed', 'in_progress'])
            ->select('trips.*')
            ->get();

        return DataTables::of($trips)
            ->addColumn('trip_id', function ($row) {
                return '#' . $row->id;
            })
            ->addColumn('driver_name', function ($row) {
                return $row->driver ? $row->driver->name : 'N/A';
            })
            ->addColumn('driver_phone', function ($row) {
                return $row->driver ? $row->driver->phone : 'N/A';
            })
            ->addColumn('customer_name', function ($row) {
                return $row->user ? $row->user->name : 'N/A';
            })
            ->addColumn('original_fare', function ($row) {
                $originalFare = $row->original_fare ?? $row->estimated_fare;
                $customerCurrency = $row->user->country->code ?? 'USD';
                $convertedAmount = $originalFare;
                return $convertedAmount;
            })
            ->addColumn('discount_amount', function ($row) {
                $discount = $row->discount_amount ?? 0;
                $customerCurrency = $row->user->country->code ?? 'USD';
                $convertedDiscount = $discount;
                $class = $discount > 0 ? 'text-danger' : 'text-muted';
                return '<span class="' . $class . '">-' . $convertedDiscount . '</span>';
            })
            ->addColumn('final_fare', function ($row) {
                $finalFare = $row->final_fare ?? $row->estimated_fare;
                $customerCurrency = $row->user->country->code ?? 'USD';
                $convertedAmount = $finalFare;
                return $convertedAmount;
            })
            ->addColumn('coupon_used', function ($row) {
                if ($row->coupon) {
                    return '<span class="badge bg-info">' . $row->coupon->code . '</span>';
                }
                return '<span class="text-muted">No coupon</span>';
            })

            ->addColumn('status_badge', function ($row) {
                $status = $row->status;
                $badgeClass = [
                    'completed' => 'bg-success',
                    'in_progress' => 'bg-warning',
                    'cancelled' => 'bg-danger',
                    'pending' => 'bg-secondary',
                    'accepted' => 'bg-info'
                ][$status] ?? 'bg-secondary';

                return '<span class="badge ' . $badgeClass . '">' . ucfirst(str_replace('_', ' ', $status)) . '</span>';
            })
            ->addColumn('currency_info', function ($row) {
                $customerCurrency = $row->user->country->code ?? 'USD';
                $driverCurrency = $row->driver->country->code ?? 'USD';

                $info = [];
                if ($customerCurrency !== 'USD') {
                    $info[] = 'Customer: ' . $customerCurrency;
                }
                if ($driverCurrency !== 'USD') {
                    $info[] = 'Driver: ' . $driverCurrency;
                }

                return count($info) > 0
                    ? '<small class="text-muted">' . implode(', ', $info) . '</small>'
                    : '<small class="text-muted">USD</small>';
            })
            ->addColumn('action', function ($row) {
                return '
                    <a href="' . route('admin.trips.financial.details', $row->id) . '" class="btn btn-sm btn-info">
                        <i class="fas fa-calculator"></i> Details
                    </a>
                    <a href="' . route('admin.drivers.show', $row->driver_id ?? 'null') . '" class="btn btn-sm btn-primary">
                        <i class="fas fa-eye"></i> Driver Profile
                    </a>';
            })
            ->rawColumns(['discount_amount', 'coupon_used', 'status_badge', 'currency_info', 'action'])
            ->make(true);
    }

    public function financialDetails($tripId)
    {
        $trip = Trip::with(['driver', 'user', 'coupon', 'tripDetails'])
            ->findOrFail($tripId);

        $financialBreakdown = $this->getFinancialBreakdown($trip);

        return view('admin.trips.financial-details', compact('trip', 'financialBreakdown'));
    }

    private function calculateDriverEarnings(Trip $trip): float
    {
        $finalFare = $trip->final_fare ?? $trip->estimated_fare;
        $driverPercentage = 0.80; // 80%
        return $finalFare * $driverPercentage;
    }

    private function getFinancialBreakdown(Trip $trip): array
    {
        $originalFare = $trip->original_fare ?? $trip->estimated_fare;
        $discountAmount = $trip->discount_amount ?? 0;
        $finalFare = $trip->final_fare ?? $trip->estimated_fare;
        $driverEarnings = $this->calculateDriverEarnings($trip);
        $platformEarnings = $finalFare - $driverEarnings;

        // Get currencies
        $customerCurrency = $trip->user->country->code ?? 'USD';
        $driverCurrency = $trip->driver->country->code ?? 'USD';

        // Convert amounts to appropriate currencies
        $convertedOriginalFare = $originalFare;
        $convertedDiscount = $discountAmount;
        $convertedFinalFare = $finalFare;
        $convertedDriverEarnings = $driverEarnings;
        $convertedPlatformEarnings = $platformEarnings;

        return [
            // Original amounts in USD (for calculations)
            'original_fare_usd' => $originalFare,
            'discount_amount_usd' => $discountAmount,
            'final_fare_usd' => $finalFare,
            'driver_earnings_usd' => $driverEarnings,
            'platform_earnings_usd' => $platformEarnings,

            // Converted amounts for display
            'original_fare' => $convertedOriginalFare,
            'discount_amount' => $convertedDiscount,
            'final_fare' => $convertedFinalFare,
            'driver_earnings' => $convertedDriverEarnings,
            'platform_earnings' => $convertedPlatformEarnings,

            // Currency info
            'customer_currency' => $customerCurrency,
            'driver_currency' => $driverCurrency,
            'driver_percentage' => '80%',
            'discount_percentage' => $originalFare > 0 ? ($discountAmount / $originalFare) * 100 : 0,

            // Formatted strings for display
            'original_fare_formatted' => $convertedOriginalFare,
            'discount_amount_formatted' => $convertedDiscount,
            'final_fare_formatted' => $convertedFinalFare,
            'driver_earnings_formatted' => $convertedDriverEarnings,
            'platform_earnings_formatted' => $convertedPlatformEarnings,
        ];
    }
}
