<?php

namespace App\Http\Controllers\Api\Driver;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use App\Http\Requests\Api\Profile\User\UserUpdateProfileRequest;
use App\Models\User;
use Exception;
use Illuminate\Support\Facades\DB;
use App\Http\Resources\Shared\UserResource;
use App\Http\Requests\Api\Profile\User\UserChangePasswordRequest;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\Request;



class DriverProfileController extends Controller
{

    public function getDriverById($id)
    {
        try {
            // Retrieve the driver from the local database
            $driver = User::find($id);

            if (!$driver) {
                return response()->json([
                    'message' => 'Driver not found'
                ], 404);
            }

            return response()->json([
                'message' => 'Driver found successfully',
                'driver' => $driver
            ], 200);

        } catch (Exception $e) {
            return response()->json([
                'message' => 'Something went wrong',
                'error' => $e->getMessage()
            ], 500);
        }
    }


   public function update(Request $request)
{
    $user = Auth::user();

    $validated = $request->validate([
        'name'     => 'required|string|max:255',
        'email'    => 'nullable|email|max:255|unique:users,email,' . $user->id,
        'phone'    => 'nullable|string|max:20|unique:users,phone,' . $user->id,
        'language' => 'nullable|string|max:10',
        'avatar'   => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:2048',
    ]);

    if ($request->hasFile('avatar')) {
        $avatarPath = $request->file('avatar')->store('avatars', 'public');
        $validated['avatar'] = $avatarPath;
    }

    $user->update($validated);
    $user->avatar = asset('storage/' . $user->avatar);
    return response()->json([
        "message" => "Update is successful",
        "user" => $user, 
    ]);
}


public function destroy()
{
    DB::beginTransaction();

    try {
        $user = Auth::user();

        if (!$user) {
            return response()->json([
                'message' => 'User not found'
            ], 404);
        }

        $user->deviceTokens()->delete();

        $user->delete();

        DB::commit();

        return response()->json([
            'message' => 'Account deleted successfully'
        ]);
    } catch (Exception $e) {
        DB::rollBack();

        return response()->json([
            'message' => 'Something went wrong',
            'error' => $e->getMessage()
        ], 500);
    }
}


    public function updatePassword(UserChangePasswordRequest $request)
{
    $user = Auth::user();

    DB::beginTransaction();
    try {
        $user->password = Hash::make($request->input('password'));
        $user->save();

        DB::commit();

        return response()->json([
            'message' => 'Password updated successfully',
        ]);
    } catch (Exception $e) {
        DB::rollBack();
        return response()->json([
            'message' => 'Something went wrong',
            'error'   => $e->getMessage(),
        ], 500);
    }
}

}
