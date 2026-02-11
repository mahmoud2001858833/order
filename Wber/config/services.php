<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'mpgs' => [
        'merchant_id'  => env('MPGS_MERCHANT_ID'),
        'api_username' => env('MPGS_API_USERNAME'),
        'api_password' => env('MPGS_API_PASSWORD'),
        'base_url'     => env('MPGS_BASE_URL', 'https://test-network.mtf.gateway.mastercard.com/api/rest/version/100/'),
    ],

    'syera' => [
        'api_url' => env('SYERA_API_URL'),
        'token' => env('SYERA_TOKEN'),
    ],

    'stripe' => [
        'secret' => env('STRIPE_SECRET'),
        'key' => env('STRIPE_KEY'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
    ],

    'josms' => [
        'acc_name' => env('JOSMS_ACC_NAME'),
        'acc_pass' => env('JOSMS_ACC_PASS'),
        'sender_id' => env('JOSMS_SENDER_ID'),
    ],

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'google_maps' => [
        'api_key' => env('GOOGLE_MAPS_API_KEY'),
    ],

];
