@push('plugin-styles')
    <link href="https://cdn.datatables.net/1.11.5/css/jquery.dataTables.min.css" rel="stylesheet" />
    <link href="https://cdn.datatables.net/1.11.5/css/responsive.dataTables.min.css" rel="stylesheet" />
@endpush

@push('plugin-scripts')
    <script src="https://cdn.datatables.net/1.11.5/js/jquery.dataTables.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.bootstrap5.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.responsive.min.js"></script>
@endpush

@extends('layouts.app')

@section('content')
<div class="card">
    <div class="card-header">
        <h3 class="card-title">{{ __('dashboard.users.user_issues') }}</h3>
    </div>

    <div class="card-body">
        <div class="table-responsive">
            <x-data-table
                title=""
                table-id="user-issues-table"
                fetch-url="{{ route('admin.users.issues.data') }}"

                :columns="[
                    __('dashboard.users.avatar'),
                    __('dashboard.users.name'),
                    __('dashboard.users.email'),
                    __('dashboard.users.phone'),
                    __('dashboard.users.role'),
                    __('dashboard.users.status'),
                    __('dashboard.users.issues'),
                    __('dashboard.users.actions'),
                ]"

                :columns-config="[
                    ['data' => 'avatar', 'name' => 'avatar', 'orderable' => false, 'searchable' => false],
                    ['data' => 'name', 'name' => 'name'],
                    ['data' => 'email', 'name' => 'email'],
                    ['data' => 'phone', 'name' => 'phone'],
                    ['data' => 'role', 'name' => 'role'],
                    ['data' => 'status', 'name' => 'status', 'orderable' => false, 'searchable' => false],
                    ['data' => 'issues', 'name' => 'issues', 'orderable' => false, 'searchable' => false],
                    ['data' => 'action', 'name' => 'action', 'orderable' => false, 'searchable' => false],
                ]"
            />
        </div>
    </div>
</div>

<!-- User Issues Details Modal -->
<div class="modal fade" id="userIssuesDetailsModal" tabindex="-1" aria-labelledby="userIssuesDetailsModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content rounded-4 shadow-sm border-0">
            <div class="modal-header bg-light">
                <h5 class="modal-title fw-bold" id="userIssuesDetailsModalLabel">{{ __('dashboard.users.user_issues') }}</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body" id="user-issues-details-content">
                <p class="text-muted">{{ __('dashboard.users.loading_issues') }}</p>
            </div>
            <div class="modal-footer bg-light">
                <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">{{ __('dashboard.users.close') ?? 'Close' }}</button>
            </div>
        </div>
    </div>
</div>
@endsection

@push('custom-scripts')
<script>
$(document).ready(function() {
    $(document).on('TableReady', function () {
        // View User Issues Button Handler
        $(document).on('click', '.view-user-issues-btn', function() {
            const userId = $(this).data('id');
            const userName = $(this).data('name');

            $('#userIssuesDetailsModalLabel').text(`{{ __('dashboard.users.user_issues') }} - ${userName}`);
            $('#user-issues-details-content').html(`<p class="text-muted">{{ __('dashboard.users.loading_issues') }}</p>`);
            $('#userIssuesDetailsModal').modal('show');

            // Fetch user issues details
            const url = "{{ route('admin.users.issues.details', ':id') }}".replace(':id', userId);

            $.ajax({
                url: url,
                method: 'GET',
                success: function(response) {
                    if (response.success) {
                        $('#user-issues-details-content').html(response.html);
                    } else {
                        $('#user-issues-details-content').html(`<p class="text-danger">{{ __('dashboard.users.failed_load_issues') }}</p>`);
                    }
                },
                error: function() {
                    $('#user-issues-details-content').html(`<p class="text-danger">{{ __('dashboard.users.error_load_issues') }}</p>`);
                }
            });
        });
    });
});
</script>
@endpush
