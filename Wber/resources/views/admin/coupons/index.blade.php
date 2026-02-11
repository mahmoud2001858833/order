@extends('layouts.app')

@push('plugin-scripts')
    <script src="https://cdn.datatables.net/1.11.5/js/jquery.dataTables.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.bootstrap5.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.responsive.min.js"></script>
@endpush
@push('plugin-styles')
    <link href="https://cdn.datatables.net/1.11.5/css/jquery.dataTables.min.css" rel="stylesheet" />
    <link href="https://cdn.datatables.net/1.11.5/css/responsive.dataTables.min.css" rel="stylesheet" />
@endpush

@section('content')


<button class="btn btn-primary mb-3" id="createCouponBtn">{{ __('dashboard.coupons.add_new_coupon') }}</button>
<a href="{{ route('admin.coupons.export') }}" class="btn btn-outline-primary">
    <i class="material-icons-outlined">download</i>
    {{ __('dashboard.coupons.export') }}
</a>
<!-- Coupon Create Modal -->
<div class="modal fade" id="createCouponModal" tabindex="-1" aria-labelledby="createCouponModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="createCouponModalLabel">{{ __('dashboard.coupons.create_coupon') }}</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <form id="createCouponForm">
                    <div class="mb-3">
                        <label for="coupon_code" class="form-label">{{ __('dashboard.coupons.code') }}</label>
                        <input type="text" class="form-control" id="coupon_code" name="code" pattern="\S+" title="{{ __('dashboard.coupons.no_spaces_allowed') }}" required>
                    </div>
                    <div class="mb-3">
                        <label for="coupon_type" class="form-label">{{ __('dashboard.coupons.type') }}</label>
                        <select class="form-control" id="coupon_type" name="type" required>
                            <option value="fixed">{{ __('dashboard.coupons.fixed_amount') }}</option>
                            <option value="percent">{{ __('dashboard.coupons.percent') }}</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <div class="d-flex justify-content-end">
                            <div class="btn-group mb-3" role="group" aria-label="Currency selection">
                                @foreach($currencies as $currency)
                                    <input type="radio" class="btn-check" name="currency"
                                        id="currency{{ $currency->id }}"
                                        value="{{ $currency->code }}"
                                        autocomplete="off"
                                        {{ $currency->code === 'USD' ? 'checked' : '' }} required>
                                    <label class="btn btn-outline-primary" for="currency{{ $currency->id }}">
                                        {{ $currency->code }}
                                    </label>
                                @endforeach
                            </div>
                        </div>
                        <label for="coupon_value" class="form-label">{{ __('dashboard.coupons.value') }}</label>
                        <input type="number" class="form-control" id="coupon_value" name="value" required step="0.01" min="0.01">
                    </div>
                    <div class="mb-3">
                        <label for="coupon_max_uses" class="form-label">{{ __('dashboard.coupons.max_uses') }}</label>
                        <input type="number" class="form-control" id="coupon_max_uses" name="max_uses" min="1">
                    </div>
                    <div class="mb-3">
                        <label for="coupon_max_uses_per_user" class="form-label">{{ __('dashboard.coupons.max_uses_per_user') }}</label>
                        <input type="number" class="form-control" id="coupon_max_uses_per_user" name="max_uses_per_user" min="1">
                    </div>
                    <div class="mb-3">
                        <label for="coupon_min_trip_amount" class="form-label">{{ __('dashboard.coupons.min_trip_amount') }}</label>
                        <input type="number" class="form-control" id="coupon_min_trip_amount" name="min_trip_amount" min="0">
                    </div>
                    <div class="mb-3">
                        <label for="coupon_starts_at" class="form-label">{{ __('dashboard.coupons.starts_at') }}</label>
                        <input type="datetime-local" class="form-control" id="coupon_starts_at" name="starts_at">
                    </div>
                    <div class="mb-3">
                        <label for="coupon_expires_at" class="form-label">{{ __('dashboard.coupons.expires_at') }}</label>
                        <input type="datetime-local" class="form-control" id="coupon_expires_at" name="expires_at">
                    </div>
                    <div class="mb-3">
                        <label for="coupon_is_active" class="form-label">{{ __('dashboard.coupons.status') }}</label>
                        <select class="form-control" id="coupon_is_active" name="is_active" required>
                            <option value="1">{{ __('dashboard.coupons.active') }}</option>
                            <option value="0">{{ __('dashboard.coupons.inactive') }}</option>
                        </select>
                    </div>
                    <button type="submit" class="btn btn-primary">{{ __('dashboard.coupons.create') }}</button>
                </form>
            </div>
        </div>
    </div>
</div>

<!-- Coupon Update Modal -->
<div class="modal fade" id="updateCouponModal" tabindex="-1" aria-labelledby="updateCouponModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="updateCouponModalLabel">{{ __('dashboard.coupons.update_coupon') }}</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <form id="updateCouponForm">
                    <input type="hidden" id="update_coupon_id" name="id">
                    <div class="mb-3">
                        <label for="update_coupon_code" class="form-label">{{ __('dashboard.coupons.code') }}</label>
                        <input type="text" class="form-control" id="update_coupon_code" name="code" required>
                    </div>
                    <div class="mb-3">
                        <label for="update_coupon_type" class="form-label">{{ __('dashboard.coupons.type') }}</label>
                        <select class="form-control" id="update_coupon_type" name="type" required>
                            <option value="fixed">{{ __('dashboard.coupons.fixed_amount') }}</option>
                            <option value="percent">{{ __('dashboard.coupons.percent') }}</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label for="update_coupon_value" class="form-label">{{ __('dashboard.coupons.value') }}</label>
                        <input type="number" class="form-control" id="update_coupon_value" name="value" required min="0">
                    </div>
                    <div class="mb-3">
                        <label for="update_coupon_max_uses" class="form-label">{{ __('dashboard.coupons.max_uses') }}</label>
                        <input type="number" class="form-control" id="update_coupon_max_uses" name="max_uses" min="1">
                    </div>
                    <div class="mb-3">
                        <label for="update_coupon_max_uses_per_user" class="form-label">{{ __('dashboard.coupons.max_uses_per_user') }}</label>
                        <input type="number" class="form-control" id="update_coupon_max_uses_per_user" name="max_uses_per_user" min="1">
                    </div>
                    <div class="mb-3">
                        <label for="update_coupon_min_trip_amount" class="form-label">{{ __('dashboard.coupons.min_trip_amount') }}</label>
                        <input type="number" class="form-control" id="update_coupon_min_trip_amount" name="min_trip_amount" min="0">
                    </div>
                    <div class="mb-3">
                        <label for="update_coupon_starts_at" class="form-label">{{ __('dashboard.coupons.starts_at') }}</label>
                        <input type="datetime-local" class="form-control" id="update_coupon_starts_at" name="starts_at">
                    </div>
                    <div class="mb-3">
                        <label for="update_coupon_expires_at" class="form-label">{{ __('dashboard.coupons.expires_at') }}</label>
                        <input type="datetime-local" class="form-control" id="update_coupon_expires_at" name="expires_at">
                    </div>
                    <div class="mb-3">
                        <label for="update_coupon_is_active" class="form-label">{{ __('dashboard.coupons.status') }}</label>
                        <select class="form-control" id="update_coupon_is_active" name="is_active" required>
                            <option value="1">{{ __('dashboard.coupons.active') }}</option>
                            <option value="0">{{ __('dashboard.coupons.inactive') }}</option>
                        </select>
                    </div>
                    <button type="submit" class="btn btn-primary">{{ __('dashboard.coupons.update') }}</button>
                </form>
            </div>
        </div>
    </div>
</div>

<div class="table-responsive">
    <x-data-table
        title="{{ __('dashboard.coupons.coupons') }}"
        table-id="coupons-table"
        fetch-url="{{ route('admin.coupons.data') }}"
        :columns="[
            __('dashboard.coupons.code'),
            __('dashboard.coupons.type'),
            __('dashboard.coupons.value'),
            __('dashboard.coupons.max_uses'),
            __('dashboard.coupons.max_uses_per_user'),
            __('dashboard.coupons.used_by'),
            __('dashboard.coupons.min_trip_amount'),
            __('dashboard.coupons.starts_at'),
            __('dashboard.coupons.expires_at'),
            __('dashboard.coupons.status'),
            __('dashboard.coupons.actions')
        ]"
        :columns-config="[
            ['data' => 'code', 'name' => 'code'],
            ['data' => 'type', 'name' => 'type'],
            ['data' => 'value', 'name' => 'value'],
            ['data' => 'max_uses', 'name' => 'max_uses'],
            ['data' => 'max_uses_per_user', 'name' => 'max_uses_per_user'],
            ['data' => 'used_by', 'name' => 'used_by', 'orderable' => false, 'searchable' => false],
            ['data' => 'min_trip_amount', 'name' => 'min_trip_amount'],
            ['data' => 'starts_at', 'name' => 'starts_at'],
            ['data' => 'expires_at', 'name' => 'expires_at'],
            ['data' => 'is_active', 'name' => 'is_active'],
            ['data' => 'action', 'name' => 'action', 'orderable' => false, 'searchable' => false]
        ]"
    />
</div>

@endsection

@push('custom-scripts')
<script>
$(document).ready(function () {
    const table = window['couponsTable'] || $('#coupons-table').DataTable();

    $('#createCouponBtn').on('click', function () {
        clearCreateCouponForm();
        $('#createCouponModal').modal('show');
    });

    $('#createCouponForm').on('submit', function (e) {
        e.preventDefault();
        const currency = $('input[name="currency"]:checked').val() || 'USD';
        const formData = $(this).serialize() + '&currency=' + encodeURIComponent(currency);
        $.ajax({
            url: "{{ route('admin.coupons.store') }}",
            method: 'POST',
            data: formData,
            headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
            success: function (res) {
                table.ajax.reload();
                $('#createCouponModal').modal('hide');
                showToast('success', res.message);
            },
            error: function (xhr) {
                showToast('error', xhr.responseJSON?.message || 'An error occurred.');
            }
        });
    });

    $(document).on('click', '.edit-coupon', function () {
        const id = $(this).data('id');
        $.get(`{{ route('admin.coupons.edit', ['coupon' => ':id']) }}`.replace(':id', id), function (data) {
            fillUpdateCouponForm(data);
            $('#updateCouponModal').modal('show');
        });
    });

    $('#updateCouponForm').on('submit', function (e) {
        e.preventDefault();
        const id = $('#update_coupon_id').val();
        const formData = $(this).serialize();
        $.ajax({
            url: `{{ route('admin.coupons.update', ['coupon' => ':id']) }}`.replace(':id', id),
            method: 'PUT',
            data: formData,
            headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
            success: function (res) {
                table.ajax.reload();
                $('#updateCouponModal').modal('hide');
                showToast('success', res.message);
            },
            error: function (xhr) {
                showToast('error', xhr.responseJSON?.message || 'An error occurred.');
            }
        });
    });

    $(document).on('click', '.delete-coupon', function () {
        if (!confirm('{{ __('dashboard.coupons.delete_confirmation') }}')) return;
        const id = $(this).data('id');
        $.ajax({
            url: `{{ route('admin.coupons.destroy', ['coupon' => ':id']) }}`.replace(':id', id),
            method: 'DELETE',
            headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
            success: function (data) {
                table.ajax.reload();
                showToast('success', data.message);
            },
            error: function (xhr) {
                showToast('error', xhr.responseJSON?.message || 'Delete failed.');
            }
        });
    });

    function clearCreateCouponForm() {
        $('#createCouponForm')[0].reset();
    }
    function fillUpdateCouponForm(data) {
        $('#update_coupon_id').val(data.id);
        $('#update_coupon_code').val(data.code);
        $('#update_coupon_type').val(data.type);
        $('#update_coupon_value').val(data.value);
        $('#update_coupon_max_uses').val(data.max_uses);
        $('#update_coupon_max_uses_per_user').val(data.max_uses_per_user);
        $('#update_coupon_min_trip_amount').val(data.min_trip_amount);
        $('#update_coupon_starts_at').val(data.starts_at ? data.starts_at.replace(' ', 'T') : '');
        $('#update_coupon_expires_at').val(data.expires_at ? data.expires_at.replace(' ', 'T') : '');
        $('#update_coupon_is_active').val(data.is_active ? '1' : '0');
    }
});
</script>
@endpush
