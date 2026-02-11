<?php

namespace App\Services\Trip;

use App\Models\Vehicle\VehicleType;
use App\Models\Coupon;
use App\Services\Currency\CurrencyService;
use App\Services\CouponService;
use Carbon\Carbon;

class VehicleTypeService
{
    protected $currencyService;
    protected $couponService;

    public function __construct(CurrencyService $currencyService, CouponService $couponService)
    {
        $this->currencyService = $currencyService;
        $this->couponService = $couponService;
    }

    public function calculateVehicleTypePrices($vehicleTypes, $distance, $eta, $promoCode = null, $user = null)
    {
        return $vehicleTypes->map(function ($type) use ($distance, $eta, $promoCode, $user) {
            if ($type->icon_url) {
                $type->icon_url = asset($type->icon_url);
            }

            $currentHour = Carbon::now()->hour;
            $isNightTime = ($currentHour >= 18 || $currentHour < 6);

            $perKmRate = $isNightTime ? $type->night_per_km_rate : $type->day_per_km_rate;
            $perMinuteRate = $isNightTime ? $type->night_per_minute_rate : $type->day_per_minute_rate;

            $totalBeforeDiscountUSD = $type->start_fare + ($distance * $perKmRate) + ($eta * $perMinuteRate);

            list($discountedTotalUSD, $promoApplied) = $this->applyPromoCode(
                $promoCode,
                $user,
                $totalBeforeDiscountUSD
            );

            $currencyCode = $this->getUserCurrencyCode($user);

            $totalBeforeDiscount = $this->currencyService->convertFromUSD($totalBeforeDiscountUSD, $currencyCode);

            $discountedTotal = $this->currencyService->convertFromUSD($discountedTotalUSD, $currencyCode);
            $formattedPrice = $this->currencyService->formatMoney($discountedTotal, $currencyCode);

            return [
                'id' => $type->id,
                'name' => $type->name,
                'avatar' => $type->icon_url,
                'price' => $discountedTotal,
                'price_USD' => $discountedTotalUSD,
                'meta' => [
                    'total_before_discount' => $totalBeforeDiscount,
                    'total_before_discount_USD' => $totalBeforeDiscountUSD,
                    'coupon_applied' => $promoApplied,
                    'coupon_code' => $promoCode ?? null,
                ],
            ];
        });
    }

    private function applyPromoCode($promoCode, $user, $totalBeforeDiscountUSD)
    {
        if (empty($promoCode)) {
            return [$totalBeforeDiscountUSD, false];
        }

        $coupon = Coupon::where('code', $promoCode)->first();

        if ($coupon && $user && $coupon->isValidFor($user, $totalBeforeDiscountUSD)) {
            $discountedTotal = $coupon->applyDiscount($totalBeforeDiscountUSD);

            // Record coupon usage
            // $this->couponService->recordUsage($user, $coupon);

            // Disable if one-time use
            // if ($coupon->max_uses == 1 || $coupon->max_uses_per_user == 1) {
            //     $coupon->update(['is_active' => false]);
            // }

            return [$discountedTotal, true];
        }

        return [$totalBeforeDiscountUSD, false];
    }

    private function getUserCurrencyCode($user)
    {
        if ($user && $user->country) {
            $countryCode = strtolower($user->country->code);

            if ($countryCode === 'jod') return 'JOD';
            if ($countryCode === 'syp') return 'SYP';
        }

        return 'USD';
    }


    public function calculateSingleVehicleTypePrice($vehicleType, $distance, $eta, $promoCode = null, $user = null)
    {
        if ($vehicleType->icon_url) {
            $vehicleType->icon_url = asset($vehicleType->icon_url);
        }

        $currentHour = \Carbon\Carbon::now()->hour;
        $isNightTime = ($currentHour >= 18 || $currentHour < 6);

        $perKmRate = $isNightTime ? $vehicleType->night_per_km_rate : $vehicleType->day_per_km_rate;
        $perMinuteRate = $isNightTime ? $vehicleType->night_per_minute_rate : $vehicleType->day_per_minute_rate;

        $totalBeforeDiscountUSD = $vehicleType->start_fare + ($distance * $perKmRate) + ($eta * $perMinuteRate);

        // Apply promo code if any
        list($discountedTotalUSD, $promoApplied) = $this->applyPromoCode(
            $promoCode,
            $user,
            $totalBeforeDiscountUSD
        );

        // Convert to user's currency
        $currencyCode = $this->getUserCurrencyCode($user);
        $totalBeforeDiscount = $this->currencyService->convertFromUSD($totalBeforeDiscountUSD, $currencyCode);
        $discountedTotal = $this->currencyService->convertFromUSD($discountedTotalUSD, $currencyCode);

        return [
            'id' => $vehicleType->id,
            'name' => $vehicleType->name,
            'avatar' => $vehicleType->icon_url,
            'price' => $discountedTotal,      // in user currency
            'price_USD' => $discountedTotalUSD, // in USD
            'meta' => [
                'total_before_discount' => $totalBeforeDiscount,
                'coupon_applied' => $promoApplied,
                'coupon_code' => $promoCode ?? null,
            ],
        ];
    }

}
