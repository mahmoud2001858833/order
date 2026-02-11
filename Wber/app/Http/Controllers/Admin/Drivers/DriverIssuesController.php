<?php

namespace App\Http\Controllers\Admin\Drivers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\DriverProfile;
use App\Models\Vehicle\Vehicle;
use App\Models\Wallet;
use App\Models\DriverAvailability;
use Yajra\DataTables\DataTables;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Spatie\Permission\Models\Role;

class DriverIssuesController extends Controller
{
    public function index()
    {
        return view('admin.drivers.issues');
    }

    public function getDriversWithIssues(Request $request)
    {
        try {
            $issueType = $request->input('issue_type', 'all');

            // Query only users with 'driver' role
            $query = User::whereHas('roles', fn($q) => $q->where('name', 'driver'))
                ->with(['driverProfile', 'driverProfile.vehicle', 'wallet', 'driverAvailability']);

            // Apply issue type filters
            if ($issueType !== 'all') {
                $query->where(function ($q) use ($issueType) {
                    switch ($issueType) {
                        case 'profile':
                            $q->whereHas('driverProfile', function ($sub) {
                                $sub->where('is_driver_verified', false)
                                    ->orWhere('registration_complete', false)
                                    ->orWhereNull('license_front')
                                    ->orWhereNull('id_card_front');
                            });
                            break;

                        case 'verification':
                            $q->whereNotIn('id', function ($sub) {
                                $sub->select('user_id')
                                    ->from('otp_verifications')
                                    ->where('verified', true);
                            });
                            break;

                        case 'vehicle':
                            $q->where(function ($sub) {
                                $sub->whereDoesntHave('driverProfile.vehicle')
                                    ->orWhereHas('driverProfile.vehicle', function ($vehicle) {
                                        $vehicle->whereNull('vehicle_type_id')
                                            ->orWhereNull('license_plate')
                                            ->orWhereNull('make');
                                    });
                            });
                            break;

                        case 'documents':
                            $q->whereHas('driverProfile', function ($sub) {
                                $sub->whereNull('license_front')
                                    ->orWhereNull('license_back')
                                    ->orWhereNull('id_card_front')
                                    ->orWhereNull('id_card_back')
                                    ->orWhereNull('vehicle_license_front')
                                    ->orWhereNull('vehicle_license_back');
                            });
                            break;

                        case 'wallet':
                            $q->whereDoesntHave('wallet')
                                ->orWhereHas('wallet', function ($sub) {
                                    $sub->where('balance', '<', 0);
                                });
                            break;

                        case 'availability':
                            $q->whereDoesntHave('driverAvailability');
                            break;
                    }
                });
            } else {
                // Show all issues
                $query->where(function ($q) {
                    $q->whereHas('driverProfile', function ($sub) {
                        $sub->where('is_driver_verified', false)
                            ->orWhere('registration_complete', false)
                            ->orWhereNull('license_front')
                            ->orWhereNull('id_card_front')
                            ->orWhereNull('license_back')
                            ->orWhereNull('id_card_back')
                            ->orWhereNull('vehicle_license_front')
                            ->orWhereNull('vehicle_license_back');
                    })
                    ->orWhereNotIn('id', function ($sub) {
                        $sub->select('user_id')
                            ->from('otp_verifications')
                            ->where('verified', true);
                    })
                    ->orWhereDoesntHave('driverProfile.vehicle')
                    ->orWhereHas('driverProfile.vehicle', function ($sub) {
                        $sub->whereNull('vehicle_type_id')
                            ->orWhereNull('license_plate')
                            ->orWhereNull('make')
                            ->orWhereNull('model');
                    })
                    ->orWhereDoesntHave('wallet')
                    ->orWhereHas('wallet', function ($sub) {
                        $sub->where('balance', '<', 0);
                    })
                    ->orWhereDoesntHave('driverAvailability');
                });
            }

            $drivers = $query->select('id', 'name', 'email', 'phone', 'avatar', 'created_at')
                ->get();

            return DataTables::of($drivers)
                ->addColumn('avatar', fn($row) =>
                    $row->avatar
                        ? '<img src="' . asset('storage/' . $row->avatar) . '" width="50" height="50" class="rounded-circle">'
                        : '<span class="text-muted">' . __('dashboard.users.no_avatar') . '</span>'
                )
                ->addColumn('role', function ($row) {
                    return __('dashboard.users.drivers');
                })
                ->addColumn('status', function ($row) {
                    return $this->getDriverStatus($row);
                })
                ->addColumn('issues', function ($row) {
                    return $this->getDriverIssuesList($row);
                })
                ->addColumn('action', function ($row) {
                    return '
                        <a href="' . route('admin.drivers.show', $row->id) . '" class="btn btn-sm btn-primary">
                            <i class="fas fa-eye"></i> ' . __('dashboard.users.view') . '
                        </a>
                        <button class="btn btn-sm btn-info view-issues-btn" data-id="' . $row->id . '" data-name="' . $row->name . '">
                            <i class="fas fa-list"></i> ' . __('dashboard.users.issues') . '
                        </button>
                    ';
                })
                ->rawColumns(['avatar', 'status', 'issues', 'action'])
                ->make(true);

        } catch (\Exception $e) {
            Log::error('Error fetching driver verifications: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => __('dashboard.users.fetch_failed'),
            ], 500);
        }
    }

    public function getDriverIssuesDetails($id)
    {
        try {
            $driver = User::with(['driverProfile', 'driverProfile.vehicle', 'wallet', 'driverAvailability'])
                ->whereHas('roles', fn($q) => $q->where('name', 'driver'))
                ->findOrFail($id);

            $issues = $this->getAllDriverIssues($driver);

            $html = $this->generateIssuesDetailsHtml($driver, $issues);

            return response()->json([
                'success' => true,
                'html' => $html
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching driver issues details: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => __('dashboard.users.fetch_failed'),
            ], 500);
        }
    }

    private function getAllDriverIssues($driver)
    {
        $issues = [];
        $profile = $driver->driverProfile;

        // OTP Verification
        $otpVerified = DB::table('otp_verifications')
            ->where('user_id', $driver->id)
            ->where('verified', true)
            ->exists();
        if (!$otpVerified) $issues[] = [
            'type' => 'verification',
            'message' => __('dashboard.users.issues_messages.otp_not_verified'),
            'severity' => 'high'
        ];

        // Profile Issues
        if (!$profile) {
            $issues[] = [
                'type' => 'profile',
                'message' => __('dashboard.users.issues_messages.driver_profile_missing'),
                'severity' => 'high'
            ];
        } else {
            if (!$profile->is_driver_verified) $issues[] = [
                'type' => 'profile',
                'message' => __('dashboard.users.issues_messages.driver_not_verified'),
                'severity' => 'high'
            ];
            if (!$profile->registration_complete) $issues[] = [
                'type' => 'profile',
                'message' => __('dashboard.users.issues_messages.registration_incomplete'),
                'severity' => 'medium'
            ];

            // Document issues
            $docs = [
                'license_front' => __('dashboard.users.issues_messages.license_front_missing'),
                'license_back' => __('dashboard.users.issues_messages.license_back_missing'),
                'id_card_front' => __('dashboard.users.issues_messages.id_card_front_missing'),
                'id_card_back' => __('dashboard.users.issues_messages.id_card_back_missing'),
                'vehicle_license_front' => __('dashboard.users.issues_messages.vehicle_license_front_missing'),
                'vehicle_license_back' => __('dashboard.users.issues_messages.vehicle_license_back_missing'),
            ];

            foreach ($docs as $field => $label) {
                if (empty($profile->$field)) {
                    $issues[] = [
                        'type' => 'documents',
                        'message' => $label,
                        'severity' => 'high'
                    ];
                }
            }

            // Vehicle Issues through profile
            $vehicle = $profile->vehicle;
            if (!$vehicle) {
                $issues[] = [
                    'type' => 'vehicle',
                    'message' => __('dashboard.users.issues_messages.no_vehicle_assigned'),
                    'severity' => 'high'
                ];
            } else {
                if (!$vehicle->vehicle_type_id) $issues[] = [
                    'type' => 'vehicle',
                    'message' => __('dashboard.users.issues_messages.vehicle_type_not_set'),
                    'severity' => 'high'
                ];
                if (!$vehicle->license_plate) $issues[] = [
                    'type' => 'vehicle',
                    'message' => __('dashboard.users.issues_messages.license_plate_missing'),
                    'severity' => 'high'
                ];
                if (!$vehicle->make) $issues[] = [
                    'type' => 'vehicle',
                    'message' => __('dashboard.users.issues_messages.vehicle_make_missing'),
                    'severity' => 'medium'
                ];
                if (!$vehicle->model) $issues[] = [
                    'type' => 'vehicle',
                    'message' => __('dashboard.users.issues_messages.vehicle_model_missing'),
                    'severity' => 'medium'
                ];
            }
        }

        // Wallet Issues
        if (!$driver->wallet) {
            $issues[] = [
                'type' => 'wallet',
                'message' => __('dashboard.users.issues_messages.wallet_not_created'),
                'severity' => 'medium'
            ];
        } else if ($driver->wallet->balance < 0) {
            $issues[] = [
                'type' => 'wallet',
                'message' => __('dashboard.users.issues_messages.negative_balance') . ': ' . $driver->wallet->balance,
                'severity' => 'high'
            ];
        }

        // Availability Issues
        if (!$driver->driverAvailability) {
            $issues[] = [
                'type' => 'availability',
                'message' => __('dashboard.users.issues_messages.availability_not_set'),
                'severity' => 'medium'
            ];
        }

        return $issues;
    }

    private function generateIssuesDetailsHtml($driver, $issues)
    {
        if (empty($issues)) {
            return '
                <div class="text-center py-4">
                    <i class="fas fa-check-circle text-success fa-3x mb-3"></i>
                    <h5 class="text-success">' . __('dashboard.users.no_issues_found') . '</h5>
                    <p class="text-muted">' . __('dashboard.users.no_pending_issues') . '</p>
                </div>
            ';
        }

        $html = '
            <div class="driver-info mb-4">
                <h6 class="fw-bold">' . __('dashboard.users.driver_information') . '</h6>
                <div class="row">
                    <div class="col-md-6">
                        <p><strong>' . __('dashboard.users.name') . ':</strong> ' . $driver->name . '</p>
                        <p><strong>' . __('dashboard.users.email') . ':</strong> ' . $driver->email . '</p>
                    </div>
                    <div class="col-md-6">
                        <p><strong>' . __('dashboard.users.phone') . ':</strong> ' . ($driver->phone ?? 'N/A') . '</p>
                        <p><strong>' . __('dashboard.users.registered') . ':</strong> ' . $driver->created_at->format('M d, Y') . '</p>
                    </div>
                </div>
            </div>

            <div class="issues-list">
                <h6 class="fw-bold">' . __('dashboard.users.issues_found', ['count' => count($issues)]) . '</h6>
                <div class="list-group">';

        foreach ($issues as $issue) {
            $badgeColor = $issue['severity'] === 'high' ? 'danger' : ($issue['severity'] === 'medium' ? 'warning' : 'info');
            $icon = $issue['severity'] === 'high' ? 'exclamation-triangle' : ($issue['severity'] === 'medium' ? 'exclamation-circle' : 'info-circle');

            $html .= '
                    <div class="list-group-item list-group-item-action">
                        <div class="d-flex w-100 justify-content-between align-items-center">
                            <div>
                                <i class="fas fa-' . $icon . ' text-' . $badgeColor . ' me-2"></i>
                                ' . $issue['message'] . '
                            </div>
                            <span class="badge bg-' . $badgeColor . '">' . __('dashboard.users.issue_types.' . $issue['type']) . '</span>
                        </div>
                    </div>';
        }

        $html .= '
                </div>
            </div>

         ';

        return $html;
    }

    private function getDriverStatus($driver)
    {
        $profile = $driver->driverProfile;
        $otpVerified = DB::table('otp_verifications')
            ->where('user_id', $driver->id)
            ->where('verified', true)
            ->exists();

        $issues = [];

        if (!$otpVerified) $issues[] = __('dashboard.users.issues_messages.otp_not_verified');
        if (!$profile) $issues[] = __('dashboard.users.issues_messages.driver_profile_missing');
        if ($profile && !$profile->is_driver_verified) $issues[] = __('dashboard.users.issues_messages.driver_not_verified');
        if ($profile && !$profile->registration_complete) $issues[] = __('dashboard.users.issues_messages.registration_incomplete');

        // Vehicle checks through driver profile
        $vehicle = $profile ? $profile->vehicle : null;
        if (!$vehicle) $issues[] = __('dashboard.users.issues_messages.no_vehicle_assigned');
        if ($vehicle && (!$vehicle->vehicle_type_id || !$vehicle->license_plate)) $issues[] = __('Incomplete Vehicle Info');

        if (!$driver->wallet) $issues[] = __('dashboard.users.issues_messages.wallet_not_created');
        if ($driver->wallet && $driver->wallet->balance < 0) $issues[] = __('dashboard.users.issues_messages.negative_balance');
        if (!$driver->driverAvailability) $issues[] = __('dashboard.users.issues_messages.availability_not_set');

        // Document checks
        if ($profile) {
            $requiredDocs = [
                'license_front', 'license_back',
                'id_card_front', 'id_card_back',
                'vehicle_license_front', 'vehicle_license_back'
            ];

            foreach ($requiredDocs as $doc) {
                if (empty($profile->$doc)) {
                    $issues[] = __('Missing :doc', ['doc' => str_replace('_', ' ', ucfirst($doc))]);
                }
            }
        }

        if (empty($issues)) {
            return '<span class="badge bg-success">' . __('dashboard.users.status_badges.ok') . '</span>';
        }

        return '<span class="badge bg-warning">' . __('dashboard.users.status_badges.issues_count', ['count' => count($issues)]) . '</span>';
    }

    private function getDriverIssuesList($driver)
    {
        $issues = [];
        $profile = $driver->driverProfile;

        // OTP Verification
        $otpVerified = DB::table('otp_verifications')
            ->where('user_id', $driver->id)
            ->where('verified', true)
            ->exists();
        if (!$otpVerified) $issues[] = __('dashboard.users.issues_messages.otp_not_verified');

        // Profile Issues
        if (!$profile) {
            $issues[] = __('dashboard.users.issues_messages.driver_profile_missing');
        } else {
            if (!$profile->is_driver_verified) $issues[] = __('dashboard.users.issues_messages.driver_not_verified');
            if (!$profile->registration_complete) $issues[] = __('dashboard.users.issues_messages.registration_incomplete');

            // Document issues
            $docs = [
                'license_front' => __('dashboard.users.issues_messages.license_front_missing'),
                'license_back' => __('dashboard.users.issues_messages.license_back_missing'),
                'id_card_front' => __('dashboard.users.issues_messages.id_card_front_missing'),
                'id_card_back' => __('dashboard.users.issues_messages.id_card_back_missing'),
                'vehicle_license_front' => __('dashboard.users.issues_messages.vehicle_license_front_missing'),
                'vehicle_license_back' => __('dashboard.users.issues_messages.vehicle_license_back_missing'),
            ];

            foreach ($docs as $field => $label) {
                if (empty($profile->$field)) $issues[] = $label;
            }

            // Vehicle Issues through profile
            $vehicle = $profile->vehicle;
            if (!$vehicle) {
                $issues[] = __('dashboard.users.issues_messages.no_vehicle_assigned');
            } else {
                if (!$vehicle->vehicle_type_id) $issues[] = __('dashboard.users.issues_messages.vehicle_type_not_set');
                if (!$vehicle->license_plate) $issues[] = __('dashboard.users.issues_messages.license_plate_missing');
                if (!$vehicle->make) $issues[] = __('dashboard.users.issues_messages.vehicle_make_missing');
                if (!$vehicle->model) $issues[] = __('dashboard.users.issues_messages.vehicle_model_missing');
            }
        }

        // Wallet Issues
        if (!$driver->wallet) {
            $issues[] = __('dashboard.users.issues_messages.wallet_not_created');
        } else if ($driver->wallet->balance < 0) {
            $issues[] = __('dashboard.users.issues_messages.negative_balance');
        }

        // Availability Issues
        if (!$driver->driverAvailability) {
            $issues[] = __('dashboard.users.issues_messages.availability_not_set');
        }

        if (empty($issues)) {
            return '<span class="text-success">' . __('dashboard.users.no_issues_found') . '</span>';
        }

        $html = '<ul class="list-unstyled mb-0">';
        foreach (array_slice($issues, 0, 3) as $issue) {
            $html .= '<li class="text-danger small">• ' . $issue . '</li>';
        }
        if (count($issues) > 3) {
            $html .= '<li class="text-muted small">• +' . (count($issues) - 3) . ' ' . __('more issues') . '</li>';
        }
        $html .= '</ul>';

        return $html;
    }
}
