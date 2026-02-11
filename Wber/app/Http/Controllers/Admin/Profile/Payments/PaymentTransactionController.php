<?php

namespace App\Http\Controllers\Admin\Profile\Payments;

use App\Http\Controllers\Controller;
use App\Models\PaymentTransaction;
use App\Models\Invoice;
use App\Models\NetworkPaymentSession;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Illuminate\Support\Facades\Response;

class PaymentTransactionController extends Controller
{
    public function index($userId)
    {
        $user = User::findOrFail($userId);
        
        return view('profile.payment.index', compact('user'));
    }
public function getTransactions(Request $request, $userId)
{
    try {
        // Verify user exists with better error handling
        $user = User::find($userId);
        if (!$user) {
            return response()->json(['error' => 'User not found'], 404);
        }
        
        $transactions = PaymentTransaction::with([
            'user', 
            'invoice', 
            'paymentGateway', 
            'networkPaymentSession'
        ])
        ->where('user_id', $userId)
        ->select(['payment_transactions.*']) // Specify table to avoid ambiguities
        ->orderByDesc('payment_transactions.created_at');

        return datatables()->eloquent($transactions)
            ->addColumn('user', fn($t) => $t->user?->name ?? '-')
            ->addColumn('invoice_id', fn($t) => $t->invoice_id ?? '-')
            ->addColumn('gateway', fn($t) => $t->paymentGateway?->name ?? '-')
            ->addColumn('amount', fn($t) => number_format($t->amount, 2))
            ->addColumn('status', fn($t) => '<span class="badge bg-' . $this->getStatusBadge($t->status) . '">' . ucfirst($t->status) . '</span>')
            ->addColumn('transaction_ref', fn($t) => $t->transaction_reference ?? '-')
            ->addColumn('payment_type', function($t) {
                try {
                    if ($t->networkPaymentSession && $t->networkPaymentSession->metadata) {
                        $metadata = is_string($t->networkPaymentSession->metadata) 
                            ? json_decode($t->networkPaymentSession->metadata, true)
                            : $t->networkPaymentSession->metadata;
                        return $metadata['payment_type'] ?? '-';
                    }
                } catch (\Exception $e) {
                    Log::error('Error parsing metadata: ' . $e->getMessage());
                }
                return '-';
            })
            ->addColumn('created_at', fn($t) => $t->created_at?->format('Y-m-d H:i') ?? 'N/A')
            ->addColumn('actions', function ($transaction) use ($userId) {
                if ($transaction->invoice_id) {
                    return '<button class="btn btn-sm btn-info view-invoice-btn" 
                            data-invoice-id="' . $transaction->invoice_id . '"
                            data-user-id="' . $userId . '"
                            title="View Invoice">
                        <i class="fas fa-file-invoice"></i> Invoice
                    </button>';
                }
                return '-';
            })
            ->rawColumns(['status', 'actions'])
            ->make(true);

    } catch (\Throwable $e) {
        Log::error('getTransactions error for user ' . $userId . ': ' . $e->getMessage());
        return response()->json(['error' => 'Failed to load transactions'], 500);
    }
}

    public function getInvoiceDetails($userId, $id)
    {
        try {
            $invoice = Invoice::with([
                'user', 
                'trip', 
                'currency', 
                'paymentGateway', 
                'transactions.networkPaymentSession'
            ])
            ->where('user_id', $userId)
            ->findOrFail($id);

            return response()->json([
                'success' => true,
                'invoice' => $invoice
            ]);
        } catch (\Exception $e) {
            Log::error('getInvoiceDetails error for user ' . $userId . ': ' . $e->getMessage());
            return response()->json(['error' => 'Invoice not found'], 404);
        }
    }

    public function exportAllPayments($userId)
    {
        try {
            $user = User::findOrFail($userId);
            $transactions = PaymentTransaction::with(['user', 'invoice', 'paymentGateway', 'networkPaymentSession'])
                ->where('user_id', $userId)
                ->orderBy('created_at', 'desc')
                ->get();

            $spreadsheet = new Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();

            // Headers
            $sheet->setCellValue('A1', 'Transaction ID');
            $sheet->setCellValue('B1', 'User');
            $sheet->setCellValue('C1', 'Invoice ID');
            $sheet->setCellValue('D1', 'Payment Gateway');
            $sheet->setCellValue('E1', 'Amount');
            $sheet->setCellValue('F1', 'Status');
            $sheet->setCellValue('G1', 'Transaction Reference');
            $sheet->setCellValue('H1', 'Payment Type');
            $sheet->setCellValue('I1', 'Created At');

            // Data
            $row = 2;
            foreach ($transactions as $transaction) {
                $paymentType = '-';
                if ($transaction->networkPaymentSession && $transaction->networkPaymentSession->metadata) {
                    $metadata = $transaction->networkPaymentSession->metadata;
                    $paymentType = $metadata['payment_type'] ?? '-';
                }

                $sheet->setCellValue('A' . $row, $transaction->id);
                $sheet->setCellValue('B' . $row, $transaction->user?->name ?? '-');
                $sheet->setCellValue('C' . $row, $transaction->invoice_id ?? '-');
                $sheet->setCellValue('D' . $row, $transaction->paymentGateway?->name ?? '-');
                $sheet->setCellValue('E' . $row, number_format($transaction->amount, 2));
                $sheet->setCellValue('F' . $row, ucfirst($transaction->status));
                $sheet->setCellValue('G' . $row, $transaction->transaction_reference ?? '-');
                $sheet->setCellValue('H' . $row, $paymentType);
                $sheet->setCellValue('I' . $row, $transaction->created_at?->format('Y-m-d H:i:s') ?? 'N/A');
                $row++;
            }

            // Auto-size columns
            foreach (range('A', 'I') as $columnID) {
                $sheet->getColumnDimension($columnID)->setAutoSize(true);
            }

            $writer = new Xlsx($spreadsheet);
            $fileName = 'payments_' . $user->name . '_' . date('Y-m-d_H-i-s') . '.xlsx';
            $filePath = storage_path('app/temp/' . $fileName);

            if (!file_exists(storage_path('app/temp'))) {
                mkdir(storage_path('app/temp'), 0755, true);
            }

            $writer->save($filePath);

            return Response::download($filePath, $fileName)->deleteFileAfterSend(true);

        } catch (\Exception $e) {
            Log::error('Error exporting payments for user ' . $userId . ': ' . $e->getMessage());
            return back()->with('error', 'Export failed: ' . $e->getMessage());
        }
    }

    public function exportInvoice($userId, $invoiceId)
    {
        try {
            $user = User::findOrFail($userId);
            $invoice = Invoice::with([
                'user', 
                'trip', 
                'currency', 
                'paymentGateway', 
                'transactions.networkPaymentSession'
            ])
            ->where('user_id', $userId)
            ->findOrFail($invoiceId);

            $spreadsheet = new Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet();

            // Title
            $sheet->setCellValue('A1', 'Invoice Details - #' . $invoice->id);
            $sheet->mergeCells('A1:F1');
            $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(14);

            // Invoice Information
            $sheet->setCellValue('A3', 'Invoice Information');
            $sheet->getStyle('A3')->getFont()->setBold(true);
            
            $sheet->setCellValue('A4', 'Invoice ID');
            $sheet->setCellValue('B4', $invoice->id);
            
            $sheet->setCellValue('A5', 'Phone');
            $sheet->setCellValue('B5', $invoice->user?->phone ?? 'N/A');
            
            
            $sheet->setCellValue('A6', 'Amount');
            $sheet->setCellValue('B6', number_format($invoice->amount, 2) . ' ' . ($invoice->currency?->code ?? ''));
            
            $sheet->setCellValue('A7', 'Status');
            $sheet->setCellValue('B7', ucfirst($invoice->status));
            
            $sheet->setCellValue('A8', 'Payment Gateway');
            $sheet->setCellValue('B8', $invoice->paymentGateway?->name ?? 'N/A');
            
            $sheet->setCellValue('A9', 'Paid At');
            $sheet->setCellValue('B9', $invoice->paid_at ? $invoice->paid_at->format('Y-m-d H:i:s') : 'N/A');
            
            $sheet->setCellValue('A10', 'Created At');
            $sheet->setCellValue('B10', $invoice->created_at->format('Y-m-d H:i:s'));

            // Trip Information
            $sheet->setCellValue('D4', 'Trip ID');
            $sheet->setCellValue('E4', $invoice->trip?->id ?? 'N/A');

            // Transactions Header
            $sheet->setCellValue('A12', 'Related Transactions');
            $sheet->getStyle('A12')->getFont()->setBold(true);
            $sheet->mergeCells('A12:F12');

            $sheet->setCellValue('A13', 'Transaction ID');
            $sheet->setCellValue('B13', 'Amount');
            $sheet->setCellValue('C13', 'Status');
            $sheet->setCellValue('D13', 'Reference');
            $sheet->setCellValue('E13', 'Payment Type');
            $sheet->setCellValue('F13', 'Created At');

            // Transactions Data
            $row = 14;
            if ($invoice->transactions && $invoice->transactions->count() > 0) {
                foreach ($invoice->transactions as $transaction) {
                    $paymentType = 'N/A';
                    if ($transaction->networkPaymentSession && $transaction->networkPaymentSession->metadata) {
                        $metadata = $transaction->networkPaymentSession->metadata;
                        $paymentType = $metadata['payment_type'] ?? 'N/A';
                    }

                    $sheet->setCellValue('A' . $row, $transaction->id);
                    $sheet->setCellValue('B' . $row, number_format($transaction->amount, 2));
                    $sheet->setCellValue('C' . $row, ucfirst($transaction->status));
                    $sheet->setCellValue('D' . $row, $transaction->transaction_reference ?? 'N/A');
                    $sheet->setCellValue('E' . $row, $paymentType);
                    $sheet->setCellValue('F' . $row, $transaction->created_at?->format('Y-m-d H:i:s') ?? 'N/A');
                    $row++;
                }
            } else {
                $sheet->setCellValue('A14', 'No related transactions found');
                $sheet->mergeCells('A14:F14');
            }

            // Auto-size columns
            foreach (range('A', 'F') as $columnID) {
                $sheet->getColumnDimension($columnID)->setAutoSize(true);
            }

            // Style headers
            $sheet->getStyle('A13:F13')->getFont()->setBold(true);
            $sheet->getStyle('A1')->getAlignment()->setHorizontal('center');

            $writer = new Xlsx($spreadsheet);
            $fileName = 'invoice_' . $invoice->id . '_' . date('Y-m-d_H-i-s') . '.xlsx';
            $filePath = storage_path('app/temp/' . $fileName);

            if (!file_exists(storage_path('app/temp'))) {
                mkdir(storage_path('app/temp'), 0755, true);
            }

            $writer->save($filePath);

            return Response::download($filePath, $fileName)->deleteFileAfterSend(true);

        } catch (\Exception $e) {
            Log::error('Error exporting invoice ' . $invoiceId . ' for user ' . $userId . ': ' . $e->getMessage());
            return back()->with('error', 'Export failed: ' . $e->getMessage());
        }
    }

    private function getStatusBadge($status)
    {
        return match($status) {
            'completed', 'success' => 'success',
            'pending' => 'warning',
            'failed', 'cancelled' => 'danger',
            default => 'secondary'
        };
    }
}