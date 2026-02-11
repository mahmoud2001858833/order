<?php

namespace App\Http\Controllers\Admin\Drivers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Cliq;
use Illuminate\Support\Facades\Validator;

class CliqController extends Controller
{
        public function index()
    {
        $cliq = Cliq::getAccount();
        return view('admin.cliq.index', compact('cliq'));
    }

    /**
     * Create or Update Cliq account
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'phone' => 'required|string|max:20',
            'display_name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'is_active' => 'sometimes|boolean'
        ]);

        if ($validator->fails()) {
            return redirect()->back()
                ->withErrors($validator)
                ->withInput();
        }

        try {
            // Check if Cliq account already exists
            $cliq = Cliq::getAccount();

            if ($cliq) {
                // Update existing account
                $cliq->update([
                    'name' => $request->name,
                    'phone' => $request->phone,
                    'display_name' => $request->display_name,
                    'description' => $request->description,
                    'is_active' => $request->has('is_active')
                ]);

                $message = 'Cliq account updated successfully';
            } else {
                // Create new account
                Cliq::create([
                    'name' => $request->name,
                    'phone' => $request->phone,
                    'display_name' => $request->display_name,
                    'description' => $request->description,
                    'is_active' => $request->has('is_active')
                ]);

                $message = 'Cliq account created successfully';
            }

            return redirect()->route('admin.drivers.cliq.index')->with('success', $message);

        } catch (\Exception $e) {
            return redirect()->back()
                ->with('error', 'Failed to save Cliq account: ' . $e->getMessage())
                ->withInput();
        }
    }
}
