<?php

namespace App\Services\OTP;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class WhatsappOTPService
{
    private $apiUrl;
    private $token;

    public function __construct()
    {
        $this->apiUrl = config('services.syera.api_url');
        $this->token = config('services.syera.token');
    }

    /**
     * Send OTP via Syera WhatsApp
     *
     * @param string $phoneNumber
     * @param string $otpCode
     * @param string $userName
     * @param string $countryCode 'JOD' or 'SYP'
     * @return bool
     */
    public function sendOTP(string $phoneNumber, string $otpCode, string $userName = 'User', string $countryCode = 'JOD'): bool
    {
        try {
            $message = "Hello {$userName}!\n\nYour verification code is: *{$otpCode}*\n\nThis code will expire in 5 minutes.\n\nDo not share this code with anyone.";

            $response = Http::timeout(30)
                ->asForm() // Send as form params
                ->post($this->apiUrl, [
                    'token' => $this->token,
                    'to' => $this->formatNumber($phoneNumber, $countryCode),
                    'body' => $message,
                ]);

            $result = $response->json();

            Log::info('Syera WhatsApp OTP sent', [
                'phone' => $phoneNumber,
                'country' => $countryCode,
                'response' => $result,
            ]);

            return isset($result['sent']) && $result['sent'] === true;
        } catch (\Exception $e) {
            Log::error('Syera WhatsApp OTP sending failed', [
                'phone' => $phoneNumber,
                'country' => $countryCode,
                'error' => $e->getMessage(),
            ]);
            return false;
        }
    }

    /**
     * Format phone number for JOD or SYP
     */
    private function formatNumber(string $phoneNumber, string $countryCode): string
    {
        $cleaned = preg_replace('/[^0-9]/', '', $phoneNumber);

        if ($countryCode === 'JOD' && !str_starts_with($cleaned, '962')) {
            $cleaned = '962' . ltrim($cleaned, '0');
        } elseif ($countryCode === 'SYP' && !str_starts_with($cleaned, '963')) {
            $cleaned = '963' . ltrim($cleaned, '0');
        }

        return $cleaned . '@c.us'; // WhatsApp JID format
    }
}
