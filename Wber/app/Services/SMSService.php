<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SMSService
{
    private string $baseUrl;
    private string $accName;
    private string $accPass;
    private string $senderId;

    public function __construct()
    {
        $this->baseUrl = "https://www.josms.net";
        $this->accName = config('services.josms.acc_name');
        $this->accPass = config('services.josms.acc_pass');
        $this->senderId = config('services.josms.sender_id');
    }


    public function getBalance()
    {
        $response = Http::get("{$this->baseUrl}/SMS/API/GetBalance", [
            'AccName' => $this->accName,
            'AccPass' => $this->accPass,
        ]);

        return $response->body();
    }

public function sendOtp(string $phone, string $message)
{
    Log::info("Sending OTP to {$phone}: {$message}");

    $response = Http::timeout(30)->get("{$this->baseUrl}/SMSServices/Clients/Prof/RestSingleSMS/SendSMS", [
        'senderid' => $this->senderId,
        'numbers'  => $phone,       
        'AccName'  => $this->accName,
        'AccPass'  => $this->accPass,
        'msg'      => $message,
    ]);

    Log::info("OTP sent to {$phone}: " . $response->body());

    return $response->body();
}

    public function sendGeneral(string $phone, string $message)
    {
        
        return Http::get("{$this->baseUrl}/SMSServices/Clients/Prof/RestSingleSMS_General/SendSMS", [
            'senderid' => $this->senderId,
            'numbers' => $phone,
            'accname' => $this->accName,
            'AccPass' => $this->accPass,
            'msg' => $message,
        ])->body();
    }


    public function sendBulk(array $phones, string $message)
    {
        $numbers = implode(",", $phones);

        return Http::get("{$this->baseUrl}/sms/api/SendBulkMessages.cfm", [
            'numbers' => $numbers,
            'senderid' => $this->senderId,
            'AccName' => $this->accName,
            'AccPass' => $this->accPass,
            'msg' => $message,
            'requesttimeout' => 5000000,
        ])->body();
    }
}
