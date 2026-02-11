<?php

namespace App\Http\Controllers\Admin\Profile\Payments;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class InvoiceController extends Controller
{

    public function index()
    {
        return view('admin.payments.invoices.index');
    }
    
    public function getInvoices(Request $request)
    {
        try {
            $invoices = Invoice::with('user', 'trip', 'currency', 'paymentGateway')
                ->orderByDesc('created_at');

            return datatables()->of($invoices)
                ->addColumn('user', fn($i) => $i->user?->name ?? '-')
                ->addColumn('trip_id', fn($i) => $i->trip_id ?? '-')
                ->addColumn('currency', fn($i) => $i->currency?->code ?? '-')
                ->addColumn('amount', fn($i) => number_format($i->amount, 2))
                ->addColumn('status', fn($i) => ucfirst($i->status))
                ->addColumn('gateway', fn($i) => $i->paymentGateway?->name ?? '-')
                ->addColumn('paid_at', fn($i) => $i->paid_at?->format('Y-m-d H:i') ?? '-')
                ->addColumn('created_at', fn($i) => $i->created_at?->format('Y-m-d H:i') ?? 'N/A')
                ->make(true);

        } catch (\Throwable $e) {
            Log::error('getInvoices error: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}
