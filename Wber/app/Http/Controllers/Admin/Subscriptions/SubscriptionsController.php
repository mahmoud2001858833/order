<?php

namespace App\Http\Controllers\Admin\Subscriptions;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Subscription;
use Illuminate\Support\Facades\Log;
use Yajra\DataTables\DataTables;
use App\Services\AudiLogsService;

class SubscriptionsController extends Controller
{
    public function index(Request $request)
    {
        return view('admin.subscriptions.index');
    }

    public function getSubscriptionsData(Request $request)
    {
        $subscriptions = Subscription::select('id', 'type', 'amount', 'duration_days', 'created_at')
            ->get();

        return DataTables::of($subscriptions)
            ->addColumn('action', function ($row) {
                return '<button class="btn btn-sm btn-info edit-item" data-id="' . $row->id . '"
                                data-url="' . route('admin.subscriptions.update', $row->id) . '" data-table="#subscriptions-table">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-sm btn-danger delete-item" data-id="' . $row->id . '" data-url="' . route('admin.subscriptions.destroy', $row->id) . '"
                            data-table="#subscriptions-table">
                                <i class="fas fa-trash"></i> Delete
                        </button>';
            })
            ->rawColumns(['action'])
            ->make(true);
    }

    public function store(Request $request)
    {
        try {
            $request->validate([
                'type' => 'required|string|max:255',
                'amount' => 'required|numeric|min:0',
                'duration_days' => 'required|integer|min:1',
            ]);

            $subscription = new Subscription();
            $subscription->type = $request->input('type');
            $subscription->amount = $request->input('amount');
            $subscription->duration_days = $request->input('duration_days');
            $subscription->save();

            $new = $subscription->toArray();
            AudiLogsService::storeLog('create', 'subscriptions', $subscription->id, null, $new);

            return response()->json([
                'success' => true,
                'message' => 'Subscription created successfully!',
                'data' => $subscription,
            ]);
        } catch (\Exception $e) {
            Log::error('Error creating subscription: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Create failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function edit(string $id)
    {
        try {
            $subscription = Subscription::findOrFail($id);

            return response()->json([
                'success' => true,
                'data' => $subscription,
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching subscription data: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch subscription data.',
            ], 500);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $request->validate([
                'type' => 'required|string|max:255',
                'amount' => 'required|numeric|min:0',
                'duration_days' => 'required|integer|min:1',
            ]);

            $subscription = Subscription::findOrFail($id);
            $old = $subscription->toArray();
            
            $subscription->type = $request->input('type');
            $subscription->amount = $request->input('amount');
            $subscription->duration_days = $request->input('duration_days');
            $subscription->save();

            $new = $subscription->fresh()->toArray();
            AudiLogsService::storeLog('update', 'subscriptions', $subscription->id, $old, $new);

            return response()->json([
                'success' => true,
                'message' => 'Subscription updated successfully!',
                'data' => $subscription,
            ]);
        } catch (\Exception $e) {
            Log::error('Error updating subscription: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Update failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function destroy($id)
    {
        try {
            $subscription = Subscription::findOrFail($id);
            $old = $subscription->toArray();
            $subscription->delete();
            
            AudiLogsService::storeLog('delete', 'subscriptions', $id, $old, null);

            return response()->json([
                'success' => true,
                'message' => 'Subscription deleted successfully!',
                'id' => $id,
            ]);
        } catch (\Exception $e) {
            Log::error('Error deleting subscription: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Delete failed: ' . $e->getMessage(),
            ], 500);
        }
    }
}

