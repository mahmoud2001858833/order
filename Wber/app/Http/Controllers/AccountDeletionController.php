<?php


namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class AccountDeletionController extends Controller
{
    public function showDeletePage()
    {
        return view('delete-account');
    }

    public function submitDeletionRequest(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
        ]);

        // Optional: send notification or log request
        Mail::raw(
            "Account deletion request from: {$request->email}",
            function ($message) {
                $message->to('info@cscbeyond.com')
                        ->subject('Account Deletion Request');
            }
        );

        return back()->with('success', 'Your account deletion request has been received. We’ll process it within 30 days.');
    }
}
