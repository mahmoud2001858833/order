<?php

namespace App\Http\Controllers\Admin\Profile\Payments;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\NetworkPaymentSession;
use Illuminate\Support\Facades\Log;

class PaymentSessionController extends Controller
{
    public function index()
    {
        return view('admin.payments.sessions.index');
    }

    public function getSessions(Request $request)
    {
        try {
            $sessions = NetworkPaymentSession::with('user', 'paymentTransaction')->orderByDesc('created_at');

            return datatables()->of($sessions)
                ->addColumn('user', fn($s) => $s->user?->name ?? '-')
                ->addColumn('payment_type', fn($s) => $s->metadata['payment_type'] ?? '-')
                ->addColumn('amount', fn($s) => number_format($s->amount, 2) . ' ' . $s->currency)
                ->addColumn('status', fn($s) => ucfirst($s->status))
                ->addColumn('transaction_ref', fn($s) => $s->paymentTransaction?->transaction_reference ?? '-')
                ->addColumn('created_at', fn($s) => $s->created_at?->format('Y-m-d H:i') ?? 'N/A')
                ->make(true);

        } catch (\Throwable $e) {
            Log::error('getSessions error: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}
