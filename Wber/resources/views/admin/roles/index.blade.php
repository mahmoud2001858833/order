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
    <!-- Button to Add New Role -->
    <button class="btn btn-primary mb-3" data-bs-toggle="modal" data-bs-target="#addRoleModal">
        <i class="material-icons-outlined me-1">add</i>
        {{ __('dashboard.roles.add_new_role') }}
    </button>

    <!-- Table with Bootstrap and custom styles -->
    <div class="table-responsive">
        <x-data-table 
            title="{{ __('dashboard.roles.system_roles') }}" 
            table-id="roles-table" 
            fetch-url="{{ route('admin.roles.data') }}"
            :columns="[
                __('dashboard.roles.id') ?? 'ID',
                __('dashboard.roles.role_name'),
                __('dashboard.roles.users_count'),
                __('dashboard.roles.permissions_count'),
                __('dashboard.roles.created_at'),
                __('dashboard.roles.actions')
            ]" 
            :columns-config="[
                ['data' => 'id', 'name' => 'id'],
                ['data' => 'name', 'name' => 'name'],
                ['data' => 'users_count', 'name' => 'users_count', 'searchable' => false],
                ['data' => 'permissions_count', 'name' => 'permissions_count', 'searchable' => false],
                ['data' => 'created_at', 'name' => 'created_at'],
                ['data' => 'actions', 'name' => 'actions', 'orderable' => false, 'searchable' => false],
            ]" 
        />
    </div>

    <!-- Add Role Modal -->
    <div class="modal fade" id="addRoleModal" tabindex="-1" aria-labelledby="addRoleModalLabel" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="addRoleModalLabel">
                        <i class="material-icons-outlined me-2">add_circle</i>
                        {{ __('dashboard.roles.add_new_role') }}
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="{{ __('dashboard.roles.cancel') }}"></button>
                </div>
                <form id="addRoleForm">
                    @csrf
                    <div class="modal-body">
                        <div class="mb-3">
                            <label for="roleName" class="form-label">{{ __('dashboard.roles.role_name') }}</label>
                            <input type="text" class="form-control" id="roleName" name="name" required
                                   placeholder="{{ __('dashboard.roles.role_name_placeholder') }}">
                            <div class="invalid-feedback"></div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">{{ __('dashboard.roles.cancel') }}</button>
                        <button type="submit" class="btn btn-primary">
                            <i class="material-icons-outlined me-1">save</i>
                            {{ __('dashboard.roles.create_role') }}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- Edit Role Modal -->
    <div class="modal fade" id="editRoleModal" tabindex="-1" aria-labelledby="editRoleModalLabel" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="editRoleModalLabel">
                        <i class="material-icons-outlined me-2">edit</i>
                        {{ __('dashboard.roles.edit_role') }}
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="{{ __('dashboard.roles.cancel') }}"></button>
                </div>
                <form id="editRoleForm">
                    @csrf
                    @method('PUT')
                    <input type="hidden" id="editRoleId" name="role_id">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label for="editRoleName" class="form-label">{{ __('dashboard.roles.role_name') }}</label>
                            <input type="text" class="form-control" id="editRoleName" name="name" required>
                            <div class="invalid-feedback"></div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">{{ __('dashboard.roles.cancel') }}</button>
                        <button type="submit" class="btn btn-primary">
                            <i class="material-icons-outlined me-1">save</i>
                            {{ __('dashboard.roles.update_role') }}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <x-confirm-delete-modal />
@endsection

@push('data-table-scripts')
<script>
$(document).ready(function() {
    $(document).on('TableReady', function() {
        const rolesTable = window['rolesTable'];

        // Add Role Form
        $('#addRoleForm').on('submit', function(e) {
            e.preventDefault();
            const formData = new FormData(this);

            $.ajax({
                url: '{{ route("admin.roles.store") }}',
                method: 'POST',
                data: formData,
                processData: false,
                contentType: false,
                success: function(response) {
                    if(response.success) {
                        $('#addRoleModal').modal('hide');
                        $('#addRoleForm')[0].reset();
                        rolesTable.ajax.reload();
                        showToast('success', response.message);
                    } else {
                        handleFormErrors(response.errors, '#addRoleForm');
                    }
                },
                error: function(xhr) {
                    showToast('error', xhr.responseJSON?.message || 'An error occurred');
                }
            });
        });

        // Edit Role
        $(document).on('click', '.edit-role', function() {
            $('#editRoleId').val($(this).data('id'));
            $('#editRoleName').val($(this).data('name'));
            $('#editRoleModal').modal('show');
        });

        // Update Role Form
        $('#editRoleForm').on('submit', function(e) {
            e.preventDefault();
            const roleId = $('#editRoleId').val();
            const formData = new FormData(this);

            $.ajax({
                url: `/dashboard/admin/roles/${roleId}`,
                method: 'POST',
                data: formData,
                processData: false,
                contentType: false,
                success: function(response) {
                    if(response.success) {
                        $('#editRoleModal').modal('hide');
                        rolesTable.ajax.reload();
                        showToast('success', response.message);
                    } else {
                        handleFormErrors(response.errors, '#editRoleForm');
                    }
                },
                error: function(xhr) {
                    showToast('error', xhr.responseJSON?.message || 'An error occurred');
                }
            });
        });

        // Delete Role
        let roleToDelete = null;
        $(document).on('click', '.delete-role', function() {
            roleToDelete = { id: $(this).data('id'), name: $(this).data('name') };
            $('#confirmDeleteModal .modal-body').html(
                '{{ __("dashboard.roles.delete_confirmation", ["role" => ":role"]) }}'.replace(':role', roleToDelete.name)
            );
            $('#confirmDeleteModal').modal('show');
        });

        $(document).on('click', '#confirmDeleteBtn', function() {
            if(roleToDelete) {
                $.ajax({
                    url: `/dashboard/admin/roles/${roleToDelete.id}`,
                    method: 'DELETE',
                    data: { _token: '{{ csrf_token() }}' },
                    success: function(response) {
                        $('#confirmDeleteModal').modal('hide');
                        if(response.success) {
                            rolesTable.ajax.reload();
                            showToast('success', response.message);
                        } else {
                            showToast('error', response.message);
                        }
                        roleToDelete = null;
                    },
                    error: function(xhr) {
                        $('#confirmDeleteModal').modal('hide');
                        showToast('error', xhr.responseJSON?.message || 'An error occurred');
                        roleToDelete = null;
                    }
                });
            }
        });

        // Handle form errors
        function handleFormErrors(errors, formSelector) {
            $(formSelector + ' .is-invalid').removeClass('is-invalid');
            $(formSelector + ' .invalid-feedback').text('');
            $.each(errors, function(field, messages) {
                const input = $(formSelector + ' [name="' + field + '"]');
                input.addClass('is-invalid');
                input.siblings('.invalid-feedback').text(messages[0]);
            });
        }

        $('.modal').on('hidden.bs.modal', function() {
            $(this).find('.is-invalid').removeClass('is-invalid');
            $(this).find('.invalid-feedback').text('');
        });
    });
});
</script>
@endpush
