<?php

namespace App\Http\Controllers\Api\Driver;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Cliq;

class CliqController extends Controller
{
       public function index()
    {
        try {
            $cliqs = Cliq::active()->get(['id', 'name', 'phone', 'display_name', 'description']);

            return response()->json([
                'success' => true,
                'data' => $cliqs,
                'message' => 'Cliq accounts retrieved successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to retrieve Cliq accounts',
                'error' => $e->getMessage()
            ], 500);
        }
    }

}
