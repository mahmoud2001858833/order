<?php

namespace App\Http\Controllers\Admin\Users;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use Illuminate\Http\Request;
use Yajra\DataTables\DataTables;
use App\Services\AudiLogsService;
use App\Models\Currency;
use App\Services\Currency\CurrencyService;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Illuminate\Support\Facades\Response;
use Illuminate\Support\Facades\Log;

class CouponController extends Controller
{

    protected CurrencyService $currencyService;

    public function __construct(CurrencyService $currencyService)
    {
        $this->currencyService = $currencyService;
    }

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
         $currencies = Currency::all(); 
        $coupons = Coupon::latest()->paginate(20);
        return view('admin.coupons.index', compact('coupons','currencies'));
    }


public function store(Request $request)
{
    $request->validate([
        'code' => 'required|string|unique:coupons,code',
        'type' => 'required|in:fixed,percent',
        'value' => 'required|numeric|min:0',
        'currency' => 'required|in:USD,JOD,SYP',
        'max_uses' => 'nullable|integer|min:1',
        'max_uses_per_user' => 'nullable|integer|min:1',
        'min_trip_amount' => 'nullable|numeric|min:0',
        'starts_at' => 'nullable|date',
        'expires_at' => 'nullable|date|after:starts_at',
        'is_active' => 'required|boolean'
    ]);

    $data = $request->only([
        'code','type','value','max_uses','max_uses_per_user',
        'min_trip_amount','starts_at','expires_at','is_active'
    ]);

    $currency = $request->input('currency', 'USD');

    if ($data['type'] === 'fixed') {
        $data['value'] = $this->currencyService->convertToUSD((float)$data['value'], $currency);

        if (!is_null($data['min_trip_amount'])) {
            $data['min_trip_amount'] = $this->currencyService->convertToUSD((float)$data['min_trip_amount'], $currency);
        }
    }

    $coupon = Coupon::create($data);

    AudiLogsService::storeLog('create', 'coupon', $coupon->id, null, $coupon->toArray());

    if ($request->wantsJson() || $request->ajax()) {
        return response()->json(['success' => true, 'data' => $coupon, 'message' => 'Coupon created successfully.']);
    }
    return redirect()->route('admin.coupons.index')->with('success', 'Coupon created successfully.');
}



    public function update(Request $request, Coupon $coupon)
    {
        $request->validate([
            'code' => 'required|string|unique:coupons,code,' . $coupon->id,
            'type' => 'required|in:fixed,percent',
            'value' => 'required|numeric|min:0',
            'max_uses' => 'nullable|integer|min:1',
            'max_uses_per_user' => 'nullable|integer|min:1',
            'min_trip_amount' => 'nullable|numeric|min:0',
            'starts_at' => 'nullable|date',
            'expires_at' => 'nullable|date|after:starts_at',
            'is_active' => 'required|boolean'
        ]);

        $old = $coupon->toArray();;
        $coupon->update($request->all());
        $new = $coupon->toArray();;

        AudiLogsService::storeLog('create', 'coupon', $coupon->id, $old, $new);


        if ($request->wantsJson() || $request->ajax()) {
            return response()->json(['success' => true, 'data' => $coupon, 'message' => 'Coupon updated successfully.']);
        }
        return redirect()->route('admin.coupons.index')->with('success', 'Coupon updated successfully.');
    }

    public function destroy(Request $request, Coupon $coupon)
    {
        $coupon->delete();
        $old = $coupon->toArray();;
        $coupon->update($request->all());
        AudiLogsService::storeLog('create', 'coupon', $coupon->id, $old, null);
        if ($request->wantsJson() || $request->ajax()) {
            return response()->json(['success' => true, 'message' => 'Coupon deleted successfully.']);
        }
        return redirect()->route('admin.coupons.index')->with('success', 'Coupon deleted successfully.');
    }

    public function edit(Coupon $coupon)
    {
        return response()->json($coupon);
    }

    public function getCouponsData(Request $request)
    {
        $coupons = Coupon::withCount('users')
            ->select('id', 'code', 'type', 'value', 'max_uses', 'max_uses_per_user', 'min_trip_amount', 'starts_at', 'expires_at', 'is_active', 'created_at');

return DataTables::of($coupons)
    ->addColumn('used_by', function ($row) {
        return $row->users()->sum('uses');
    })
    ->addColumn('action', function ($row) {
        return '
            <form action="' . route('admin.coupons.destroy', $row->id) . '" method="POST" style="display:inline-block;">'
            . csrf_field() . method_field('DELETE') .
            '<button type="submit" class="btn btn-sm btn-danger" onclick="return confirm(\'Are you sure?\')">Delete</button></form>';
    })
    ->editColumn('value', function ($row) {
        return $row->type === 'fixed' ? $row->value . ' $' : $row->value . ' %';
    })
    ->editColumn('type', function ($row) {
        return $row->type === 'fixed' ? 'Fixed Amount' : 'Percent';
    })
    ->editColumn('is_active', function ($row) {
        return $row->is_active
            ? '<span class="badge bg-success">Active</span>'
            : '<span class="badge bg-danger">Inactive</span>';
    })
    ->editColumn('starts_at', function ($row) {
        return $row->starts_at ? date('Y-m-d H:i', strtotime($row->starts_at)) : '-';
    })
    ->editColumn('expires_at', function ($row) {
        return $row->expires_at ? date('Y-m-d H:i', strtotime($row->expires_at)) : '-';
    })
    ->rawColumns(['action', 'is_active'])
    ->make(true);

    }



    public function export(Request $request)
{
    try {
        $coupons = Coupon::withCount('users')
            ->orderBy('created_at', 'desc')
            ->get();

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();

        // Headers
        $sheet->setCellValue('A1', 'Code');
        $sheet->setCellValue('B1', 'Type');
        $sheet->setCellValue('C1', 'Value');
        $sheet->setCellValue('D1', 'Max Uses');
        $sheet->setCellValue('E1', 'Max Uses/User');
        $sheet->setCellValue('F1', 'Min Trip Amount');
        $sheet->setCellValue('G1', 'Used By');
        $sheet->setCellValue('H1', 'Starts At');
        $sheet->setCellValue('I1', 'Expires At');
        $sheet->setCellValue('J1', 'Is Active');
        $sheet->setCellValue('K1', 'Created At');

        // Data
        $row = 2;
        foreach ($coupons as $coupon) {
            $sheet->setCellValue('A' . $row, $coupon->code);
            $sheet->setCellValue('B' . $row, $coupon->type === 'fixed' ? 'Fixed Amount' : 'Percent');
            $sheet->setCellValue('C' . $row, $coupon->type === 'fixed' ? $coupon->value . ' USD' : $coupon->value . ' %');
            $sheet->setCellValue('D' . $row, $coupon->max_uses ?? 'N/A');
            $sheet->setCellValue('E' . $row, $coupon->max_uses_per_user ?? 'N/A');
            $sheet->setCellValue('F' . $row, $coupon->min_trip_amount ? $coupon->min_trip_amount . ' USD' : 'N/A');
            $sheet->setCellValue('G' . $row, $coupon->users()->sum('uses'));
            $sheet->setCellValue('H' . $row, $coupon->starts_at ? $coupon->starts_at->format('Y-m-d H:i:s') : 'N/A');
            $sheet->setCellValue('I' . $row, $coupon->expires_at ? $coupon->expires_at->format('Y-m-d H:i:s') : 'N/A');
            $sheet->setCellValue('J' . $row, $coupon->is_active ? 'Active' : 'Inactive');
            $sheet->setCellValue('K' . $row, $coupon->created_at->format('Y-m-d H:i:s'));
            $row++;
        }

        // Auto-size columns
        foreach (range('A', 'K') as $columnID) {
            $sheet->getColumnDimension($columnID)->setAutoSize(true);
        }

        $writer = new Xlsx($spreadsheet);
        $fileName = 'coupons_' . date('Y-m-d_H-i-s') . '.xlsx';
        $filePath = storage_path('app/temp/' . $fileName);

        if (!file_exists(storage_path('app/temp'))) {
            mkdir(storage_path('app/temp'), 0755, true);
        }

        $writer->save($filePath);

        return Response::download($filePath, $fileName)->deleteFileAfterSend(true);

    } catch (\Exception $e) {
        Log::error('Error exporting coupons: ' . $e->getMessage());

        return response()->json([
            'success' => false,
            'message' => 'Export failed: ' . $e->getMessage()
        ], 500);
    }
}


}
