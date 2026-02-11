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
                    <h3 class="card-title">{{ __('dashboard.trips.trip_financial_overview') }}</h3>
                </div>
                <div class="card-body">
                    <div class="table-responsive">
                        <x-data-table
                            title="{{ __('dashboard.trips.trip_financial_details') }}"
                            table-id="trip-financial-table"
                            fetch-url="{{ route('admin.trips.financial.data') }}"
                            :columns="[
                                __('dashboard.trips.trip_id'),
                                __('dashboard.trips.driver'),
                                __('dashboard.trips.driver_phone'),
                                __('dashboard.trips.customer'),
                                __('dashboard.trips.original_fare'),
                                __('dashboard.trips.discount'),
                                __('dashboard.trips.final_fare'),
                                __('dashboard.trips.coupon'),
                                __('dashboard.trips.status'),
                                __('dashboard.trips.actions')
                            ]"
                            :columns-config="[
                                ['data' => 'trip_id', 'name' => 'trip_id'],
                                ['data' => 'driver_name', 'name' => 'driver_name'],
                                ['data' => 'driver_phone', 'name' => 'driver_phone'],
                                ['data' => 'customer_name', 'name' => 'customer_name'],
                                ['data' => 'original_fare', 'name' => 'original_fare'],
                                ['data' => 'discount_amount', 'name' => 'discount_amount'],
                                ['data' => 'final_fare', 'name' => 'final_fare'],
                                ['data' => 'coupon_used', 'name' => 'coupon_used'],
                                ['data' => 'status_badge', 'name' => 'status_badge'],
                                ['data' => 'action', 'name' => 'action', 'orderable' => false, 'searchable' => false]
                            ]"
                        />
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
@endsection
