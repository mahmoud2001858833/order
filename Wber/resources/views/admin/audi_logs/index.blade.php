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
<div class="container mt-4">
    <h2 class="mb-4">{{ __('dashboard.audit.audit_logs') }}</h2>
    <div class="table-responsive">
        <x-data-table
            title="{{ __('dashboard.audit.audit_logs') }}"
            table-id="audit-logs-table"
            fetch-url="{{ route('admin.audi_logs.data') }}"
            :columns="[
                __('dashboard.audit.id'), 
                __('dashboard.audit.admin'), 
                __('dashboard.audit.action'), 
                __('dashboard.audit.table'), 
                __('dashboard.audit.record_id'), 
                __('dashboard.audit.old_values'), 
                __('dashboard.audit.new_values'), 
                __('dashboard.audit.time'), 
                __('dashboard.audit.ip'), 
                __('dashboard.audit.user_agent')
            ]"
            :columns-config="[
                ['data' => 'id', 'name' => 'id'],
                ['data' => 'admin', 'name' => 'admin'],
                ['data' => 'action', 'name' => 'action'],
                ['data' => 'table_name', 'name' => 'table_name'],
                ['data' => 'record_id', 'name' => 'record_id'],
                ['data' => 'old_values', 'name' => 'old_values', 'orderable' => false, 'searchable' => false],
                ['data' => 'new_values', 'name' => 'new_values', 'orderable' => false, 'searchable' => false],
                ['data' => 'created_at', 'name' => 'created_at'],
                ['data' => 'ip_address', 'name' => 'ip_address'],
                ['data' => 'user_agent', 'name' => 'user_agent', 'orderable' => false, 'searchable' => false],
            ]"
        />
    </div>
</div>
@endsection
