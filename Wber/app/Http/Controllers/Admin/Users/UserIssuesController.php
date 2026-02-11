<?php

namespace App\Http\Controllers\Admin\Users;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\Wallet;
use Yajra\DataTables\DataTables;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class UserIssuesController extends Controller
{
    public function index()
    {
        return view('admin.users.issues');
    }

    public function getUsersWithIssues(Request $request)
    {
        try {
            $issueType = $request->input('issue_type', 'all');

            // Query only users with 'user' role
            $query = User::whereHas('roles', fn($q) => $q->where('name', 'user'))
                ->with(['wallet']);

            // Apply issue type filters
            if ($issueType !== 'all') {
                $query->where(function ($q) use ($issueType) {
                    switch ($issueType) {
                        case 'verification':
                            $q->whereNotIn('id', function ($sub) {
                                $sub->select('user_id')
                                    ->from('otp_verifications')
                                    ->where('verified', true);
                            });
                            break;

                        case 'wallet':
                            $q->whereDoesntHave('wallet')
                                ->orWhereHas('wallet', function ($sub) {
                                    $sub->where('balance', '<', 0);
                                });
                            break;

                        case 'profile':
                            $q->where(function ($sub) {
                                $sub->whereNull('name')
                                    ->orWhereNull('email')
                                    ->orWhereNull('phone');
                            });
                            break;
                    }
                });
            } else {
                // Show all issues
                $query->where(function ($q) {
                    $q->whereNotIn('id', function ($sub) {
                        $sub->select('user_id')
                            ->from('otp_verifications')
                            ->where('verified', true);
                    })
                    ->orWhereDoesntHave('wallet')
                    ->orWhereHas('wallet', function ($sub) {
                        $sub->where('balance', '<', 0);
                    })
                    ->orWhere(function ($sub) {
                        $sub->whereNull('name')
                            ->orWhereNull('email')
                            ->orWhereNull('phone');
                    });
                });
            }

            $users = $query->select('id', 'name', 'email', 'phone', 'avatar', 'created_at')
                ->get();

            return DataTables::of($users)
                ->addColumn('avatar', fn($row) =>
                    $row->avatar
                        ? '<img src="' . asset('storage/' . $row->avatar) . '" width="50" height="50" class="rounded-circle">'
                        : '<span class="text-muted">No Avatar</span>'
                )
                ->addColumn('role', fn($row) => __('dashboard.users.users'))
                ->addColumn('status', fn($row) => $this->getUserStatus($row))
                ->addColumn('issues', fn($row) => $this->getUserIssuesList($row))
                ->addColumn('action', fn($row) => '
                    <a href="' . route('admin.drivers.show', $row->id) . '" class="btn btn-sm btn-primary">
                        <i class="fas fa-eye"></i> View
                    </a>
                    <button class="btn btn-sm btn-info view-issues-btn" data-id="' . $row->id . '" data-name="' . $row->name . '">
                        <i class="fas fa-list"></i> Issues
                    </button>
                ')
                ->rawColumns(['avatar', 'status', 'issues', 'action'])
                ->make(true);

        } catch (\Exception $e) {
            Log::error('Error fetching users with issues: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch users',
            ], 500);
        }
    }

    public function getUserIssuesDetails($id)
    {
        try {
            $user = User::with(['wallet'])
                ->whereHas('roles', fn($q) => $q->where('name', 'user'))
                ->findOrFail($id);

            $issues = $this->getAllUserIssues($user);
            $html = $this->generateIssuesDetailsHtml($user, $issues);

            return response()->json([
                'success' => true,
                'html' => $html
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching user issues details: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch user issues',
            ], 500);
        }
    }

    private function getAllUserIssues($user)
    {
        $issues = [];

        // OTP Verification
        $otpVerified = DB::table('otp_verifications')
            ->where('user_id', $user->id)
            ->where('verified', true)
            ->exists();
        if (!$otpVerified) $issues[] = ['type' => 'verification', 'message' => 'OTP not verified', 'severity' => 'high'];

        // Profile Issues
        if (!$user->name || !$user->email || !$user->phone) {
            $issues[] = ['type' => 'profile', 'message' => 'Profile incomplete', 'severity' => 'medium'];
        }

        // Wallet Issues
        if (!$user->wallet) {
            $issues[] = ['type' => 'wallet', 'message' => 'Wallet not created', 'severity' => 'medium'];
        } else if ($user->wallet->balance < 0) {
            $issues[] = ['type' => 'wallet', 'message' => 'Negative balance: ' . $user->wallet->balance, 'severity' => 'high'];
        }

        return $issues;
    }

    private function generateIssuesDetailsHtml($user, $issues)
    {
        if (empty($issues)) {
            return '<div class="text-center py-4">
                        <i class="fas fa-check-circle text-success fa-3x mb-3"></i>
                        <h5 class="text-success">No Issues Found</h5>
                        <p class="text-muted">User profile is complete and verified</p>
                    </div>';
        }

        $html = '<div class="user-info mb-4">
                    <h6 class="fw-bold">User Information</h6>
                    <div class="row">
                        <div class="col-md-6">
                            <p><strong>Name:</strong> ' . $user->name . '</p>
                            <p><strong>Email:</strong> ' . $user->email . '</p>
                        </div>
                        <div class="col-md-6">
                            <p><strong>Phone:</strong> ' . ($user->phone ?? 'N/A') . '</p>
                            <p><strong>Registered:</strong> ' . $user->created_at->format('M d, Y') . '</p>
                        </div>
                    </div>
                </div>

                <div class="issues-list">
                    <h6 class="fw-bold">Issues Found (' . count($issues) . ')</h6>
                    <div class="list-group">';

        foreach ($issues as $issue) {
            $badgeColor = $issue['severity'] === 'high' ? 'danger' : ($issue['severity'] === 'medium' ? 'warning' : 'info');
            $icon = $issue['severity'] === 'high' ? 'exclamation-triangle' : ($issue['severity'] === 'medium' ? 'exclamation-circle' : 'info-circle');

            $html .= '<div class="list-group-item list-group-item-action">
                        <div class="d-flex w-100 justify-content-between align-items-center">
                            <div><i class="fas fa-' . $icon . ' text-' . $badgeColor . ' me-2"></i>' . $issue['message'] . '</div>
                            <span class="badge bg-' . $badgeColor . '">' . ucfirst($issue['type']) . '</span>
                        </div>
                      </div>';
        }

        $html .= '</div></div>';

        return $html;
    }

    private function getUserStatus($user)
    {
        $issues = $this->getAllUserIssues($user);

        if (empty($issues)) {
            return '<span class="badge bg-success">OK</span>';
        }

        return '<span class="badge bg-warning">' . count($issues) . ' Issues</span>';
    }

    private function getUserIssuesList($user)
    {
        $issues = $this->getAllUserIssues($user);

        if (empty($issues)) return '<span class="text-success">No issues</span>';

        $html = '<ul class="list-unstyled mb-0">';
        foreach (array_slice($issues, 0, 3) as $issue) {
            $html .= '<li class="text-danger small">• ' . $issue['message'] . '</li>';
        }
        if (count($issues) > 3) {
            $html .= '<li class="text-muted small">• +' . (count($issues) - 3) . ' more issues</li>';
        }
        $html .= '</ul>';

        return $html;
    }
}
