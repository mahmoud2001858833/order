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
<button class="btn btn-primary mb-3" id="createSubscriptionBtn">{{ __('dashboard.subscriptions.add_new_subscription') }}</button>

<div class="table-responsive">
    <x-data-table 
        title="{{ __('dashboard.subscriptions.subscriptions') }}" 
        table-id="subscriptions-table" 
        fetch-url="{{ route('admin.subscriptions.data') }}"
        :columns="[__('dashboard.subscriptions.type'), __('dashboard.subscriptions.amount'), __('dashboard.subscriptions.duration_days'), __('dashboard.subscriptions.created_at'), __('dashboard.subscriptions.actions')]"
        :columns-config="[
            ['data' => 'type', 'name' => 'type'],
            ['data' => 'amount', 'name' => 'amount'],
            ['data' => 'duration_days', 'name' => 'duration_days'],
            ['data' => 'created_at', 'name' => 'created_at'],
            ['data' => 'action', 'name' => 'action', 'orderable' => false, 'searchable' => false],
        ]" 
    />
</div>

<!-- Modal to Create a New Subscription -->
<div class="modal fade" id="createSubscriptionModal" tabindex="-1" aria-labelledby="createSubscriptionModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="createSubscriptionModalLabel">{{ __('dashboard.subscriptions.create_subscription') }}</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <form id="createSubscriptionForm">
                    <div class="mb-3">
                        <label for="type" class="form-label">{{ __('dashboard.subscriptions.type') }}</label>
                        <input type="text" class="form-control" id="type" required>
                    </div>
                    <div class="mb-3">
                        <label for="amount" class="form-label">{{ __('dashboard.subscriptions.amount') }}</label>
                        <input type="number" step="0.01" class="form-control" id="amount" required>
                        <small class="text-muted">{{ __('dashboard.subscriptions.usd_note') }}</small>
                    </div>
                    <div class="mb-3">
                        <label for="duration_days" class="form-label">{{ __('dashboard.subscriptions.duration_days') }}</label>
                        <input type="number" class="form-control" id="duration_days" required>
                    </div>
                    <button type="submit" class="btn btn-primary">{{ __('dashboard.subscriptions.create') }}</button>
                </form>
            </div>
        </div>
    </div>
</div>

<!-- Modal to Update a Subscription -->
<div class="modal fade" id="updateSubscriptionModal" tabindex="-1" aria-labelledby="updateSubscriptionModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="updateSubscriptionModalLabel">{{ __('dashboard.subscriptions.update_subscription') }}</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <form id="updateSubscriptionForm">
                    <input type="hidden" id="update_subscription_id">
                    
                    <div class="mb-3">
                        <label for="update_type" class="form-label">{{ __('dashboard.subscriptions.type') }}</label>
                        <input type="text" class="form-control" id="update_type" required>
                    </div>
                    <div class="mb-3">
                        <label for="update_amount" class="form-label">{{ __('dashboard.subscriptions.amount') }}</label>
                        <input type="number" step="0.01" class="form-control" id="update_amount" required>
                        <small class="text-muted">{{ __('dashboard.subscriptions.usd_note') }}</small>
                    </div>
                    <div class="mb-3">
                        <label for="update_duration_days" class="form-label">{{ __('dashboard.subscriptions.duration_days') }}</label>
                        <input type="number" class="form-control" id="update_duration_days" required>
                    </div>
                    
                    <button type="submit" class="btn btn-primary">{{ __('dashboard.subscriptions.update') }}</button>
                </form>
            </div>
        </div>
    </div>
</div>

<script>
    $(document).on('TableReady', function() {
        
        function safeReload() {
            if (window.subscriptionsTable && typeof window.subscriptionsTable.ajax !== 'undefined') {
                window.subscriptionsTable.ajax.reload();
            } else {
                console.warn("subscriptionsTable is not ready yet.");
            }
        }

        // Show Create Subscription Modal
        $('#createSubscriptionBtn').click(function() {
            $('#createSubscriptionModal').modal('show');
        });

        // Handle form submission to create a new subscription
        $('#createSubscriptionForm').submit(function(e) {
            e.preventDefault();

            const formData = new FormData();
            formData.append('type', $('#type').val());
            formData.append('amount', $('#amount').val());
            formData.append('duration_days', $('#duration_days').val());

            $.ajax({
                url: '{{ route('admin.subscriptions.store') }}',
                method: 'POST',
                data: formData,
                contentType: false,
                processData: false,
                headers: {
                    'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
                },
                success: function(response) {
                    if (response.success) {
                        showToast('success', '{{ __("dashboard.subscriptions.created_success") }}');
                        $('#createSubscriptionModal').modal('hide');
                        $('#createSubscriptionForm')[0].reset();
                        safeReload();
                    } else {
                        showToast('error', '{{ __("dashboard.subscriptions.created_failed") }}');
                    }
                },
                error: function(xhr, status, error) {
                    showToast('error', error + ' An error occurred while creating the subscription.');
                }
            });
        });

        // Edit Subscription
        $('#subscriptions-table').on('click', '.edit-item', function() {
            const subscriptionId = $(this).data('id');

            $.ajax({
                url: '{{ route('admin.subscriptions.edit', ':id') }}'.replace(':id', subscriptionId),
                method: 'GET',
                success: function(response) {
                    if (response.success) {
                        const subscription = response.data;
                        
                        $('#update_subscription_id').val(subscription.id);
                        $('#update_type').val(subscription.type);
                        $('#update_amount').val(subscription.amount);
                        $('#update_duration_days').val(subscription.duration_days);
                        
                        $('#updateSubscriptionModal').modal('show');
                    } else {
                        showToast('error', 'Failed to fetch subscription data');
                    }
                },
                error: function(xhr, status, error) {
                    showToast('error', 'An error occurred while fetching the subscription data');
                }
            });
        });

        // Update Subscription
        $('#updateSubscriptionForm').submit(function(e) {
            e.preventDefault();

            const subscriptionId = $('#update_subscription_id').val();
            const formData = new FormData();
            formData.append('_method', 'PUT');
            formData.append('type', $('#update_type').val());
            formData.append('amount', $('#update_amount').val());
            formData.append('duration_days', $('#update_duration_days').val());

            $.ajax({
                url: '{{ route('admin.subscriptions.update', ':id') }}'.replace(':id', subscriptionId),
                method: 'POST',
                data: formData,
                contentType: false,
                processData: false,
                headers: {
                    'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
                },
                success: function(response) {
                    if (response.success) {
                        showToast('success', '{{ __("dashboard.subscriptions.updated_success") }}');
                        $('#updateSubscriptionModal').modal('hide');
                        safeReload();
                    } else {
                        showToast('error', '{{ __("dashboard.subscriptions.updated_failed") }}');
                    }
                },
                error: function(xhr, status, error) {
                    showToast('error', error + ' An error occurred while updating the subscription.');
                }
            });
        });
    });
</script>
@endsection

