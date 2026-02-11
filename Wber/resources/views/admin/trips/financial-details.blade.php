@push('plugin-scripts')
    <script src="https://cdn.datatables.net/1.11.5/js/jquery.dataTables.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.bootstrap5.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.responsive.min.js"></script>
@endpush

@push('plugin-styles')
    <link href="https://cdn.datatables.net/1.11.5/css/jquery.dataTables.min.css" rel="stylesheet" />
    <link href="https://cdn.datatables.net/1.11.5/css/responsive.dataTables.min.css" rel="stylesheet" />
@endpush

@extends('layouts.app')

@section('content')
<div class="container-fluid">
    <div class="row">
        <div class="col-12">
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">{{ __('dashboard.trips.trip_id') }} #{{ $trip->id }} - {{ __('dashboard.trips.financial_breakdown') }}</h3>
                    <a href="{{ route('admin.trips.financial.index') }}" class="btn btn-secondary float-right">
                        <i class="fas fa-arrow-left"></i> {{ __('dashboard.trips.back_to_list') }}
                    </a>
                </div>
                <div class="card-body">
                    <div class="row">
                        <!-- Trip Information -->
                        <div class="col-md-6">
                            <div class="card">
                                <div class="card-header bg-primary text-white">
                                    <h4 class="mb-0">{{ __('dashboard.trips.trip_information') }}</h4>
                                </div>
                                <div class="card-body">
                                    <table class="table table-bordered">
                                        <tr>
                                            <th>{{ __('dashboard.trips.trip_id') }}:</th>
                                            <td>#{{ $trip->id }}</td>
                                        </tr>
                                        <tr>
                                            <th>{{ __('dashboard.trips.driver') }}:</th>
                                            <td>{{ $trip->driver->name ?? 'N/A' }}</td>
                                        </tr>
                                        <tr>
                                            <th>{{ __('dashboard.trips.customer') }}:</th>
                                            <td>{{ $trip->user->name ?? 'N/A' }}</td>
                                        </tr>
                                        <tr>
                                            <th>{{ __('dashboard.trips.status') }}:</th>
                                            <td>
                                                <span class="badge bg-{{ $trip->status === 'completed' ? 'success' : 'warning' }}">
                                                    {{ ucfirst($trip->status) }}
                                                </span>
                                            </td>
                                        </tr>
                                        <tr>
                                            <th>{{ __('dashboard.trips.payment_method') }}:</th>
                                            <td>{{ ucfirst($trip->payment_method) }}</td>
                                        </tr>
                                        <tr>
                                            <th>{{ __('dashboard.trips.coupon_used') }}:</th>
                                            <td>
                                                @if($trip->coupon)
                                                    <span class="badge bg-info">{{ $trip->coupon->code }}</span>
                                                @else
                                                    <span class="text-muted">{{ __('dashboard.trips.no_coupon') }}</span>
                                                @endif
                                            </td>
                                        </tr>
                                    </table>
                                </div>
                            </div>
                        </div>

                        <!-- Financial Breakdown -->
                        <div class="col-md-6">
                            <div class="card">
                                <div class="card-header bg-success text-white">
                                    <h4 class="mb-0">{{ __('dashboard.trips.financial_breakdown') }}</h4>
                                </div>
                                <div class="card-body">
                                    <table class="table table-bordered">
                                        <tr>
                                            <th>{{ __('dashboard.trips.original_fare') }}:</th>
                                            <td class="text-end">{{ $financialBreakdown['original_fare_formatted'] }}</td>
                                        </tr>
                                        <tr>
                                            <th>{{ __('dashboard.trips.discount') }} {{ __('Applied') }}:</th>
                                            <td class="text-end text-danger">-{{ $financialBreakdown['discount_amount_formatted'] }}</td>
                                        </tr>
                                        <tr class="table-primary">
                                            <th><strong>{{ __('dashboard.trips.final_fare') }} ({{ __('dashboard.trips.customer_pays') }}):</strong></th>
                                            <td class="text-end"><strong>{{ $financialBreakdown['final_fare_formatted'] }}</strong></td>
                                        </tr>
                                    </table>
                                    <div class="row mt-2">
                                        <div class="col-12">
                                            <small class="text-muted">
                                                {{ __('dashboard.trips.currencies') }}: {{ __('dashboard.trips.customer') }} ({{ $financialBreakdown['customer_currency'] }}),
                                                {{ __('dashboard.trips.driver') }} ({{ $financialBreakdown['driver_currency'] }}),
                                            </small>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Trip Details -->
                    @if($trip->tripDetails)
                    <div class="row mt-4">
                        <div class="col-12">
                            <div class="card">
                                <div class="card-header bg-info text-white">
                                    <h4 class="mb-0">{{ __('dashboard.trips.trip_details') }}</h4>
                                </div>
                                <div class="card-body">
                                    <div class="row">
                                        <div class="col-md-3">
                                            <strong>{{ __('dashboard.trips.distance') }}:</strong> {{ $trip->tripDetails->distance_text ?? 'N/A' }}
                                        </div>
                                        <div class="col-md-3">
                                            <strong>{{ __('dashboard.trips.duration') }}:</strong> {{ $trip->tripDetails->duration_text ?? 'N/A' }}
                                        </div>
                                        <div class="col-md-3">
                                            <strong>{{ __('dashboard.trips.pickup') }}:</strong> {{ $trip->pickup_name ?? 'N/A' }}
                                        </div>
                                        <div class="col-md-3">
                                            <strong>{{ __('dashboard.trips.dropoff') }}:</strong> {{ $trip->dropoff_name ?? 'N/A' }}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    @endif
                </div>
            </div>
        </div>
    </div>
</div>
@endsection
