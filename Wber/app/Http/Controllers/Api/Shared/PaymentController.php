<?php

namespace App\Http\Controllers\Api\Shared;

use Illuminate\Http\Request;

use Illuminate\Support\Facades\Auth;
use App\Http\Controllers\Controller;

class PaymentController extends Controller
{


    public function initiate(Request $requeste)
    {

        return response()->json([
            'checkout_url' => "https://test-network.mtf.gateway.mastercard.com/"
        ]);
    }


}
