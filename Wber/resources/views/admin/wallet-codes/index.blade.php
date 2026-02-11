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
    <div class="d-flex justify-content-between align-items-center mb-4">
        <h4 class="mb-0">{{ __('dashboard.wallet_codes.wallet_recharge_codes') }}</h4>
        <div>
            <button class="btn btn-success me-2" id="generateCodeBtn">
                <i class="material-icons-outlined">add</i>
                {{ __('dashboard.wallet_codes.generate_codes') }}
            </button>
            <a href="{{ route('admin.wallet-codes.export') }}" class="btn btn-outline-primary">
                <i class="material-icons-outlined">download</i>
                {{ __('dashboard.wallet_codes.export') }}
            </a>
        </div>
    </div>

    <div class="card mb-3">
        <div class="card-body">
            <div class="row">
                <div class="col-md-3">
                    <label for="statusFilter" class="form-label">{{ __('dashboard.wallet_codes.filter_by_status') }}</label>
                    <select id="statusFilter" class="form-select">
                        <option value="">{{ __('dashboard.wallet_codes.all_statuses') }}</option>
                        <option value="unused">{{ __('dashboard.wallet_codes.unused') }}</option>
                        <option value="used">{{ __('dashboard.wallet_codes.used') }}</option>
                    </select>
                </div>
            </div>
        </div>
    </div>

    <div class="table-responsive">
        <x-data-table title="{{ __('dashboard.wallet_codes.wallet_recharge_codes') }}" table-id="wallet-codes-table"
            fetch-url="{{ route('admin.wallet-codes.data') }}" :columns="[
                __('dashboard.wallet_codes.code'), 
                __('dashboard.wallet_codes.balance'), 
                __('dashboard.wallet_codes.status'), 
                __('dashboard.wallet_codes.generated_by'), 
                __('dashboard.wallet_codes.used_by'), 
                __('dashboard.wallet_codes.created_at'), 
                __('dashboard.wallet_codes.used_at'), 
                __('dashboard.wallet_codes.actions')
            ]" :columns-config="[
                ['data' => 'code', 'name' => 'code'],
                ['data' => 'formatted_balance', 'name' => 'balance'],
                ['data' => 'status_badge', 'name' => 'status'],
                ['data' => 'generated_by_name', 'name' => 'generated_by'],
                ['data' => 'used_by_name', 'name' => 'used_by'],
                ['data' => 'formatted_created_at', 'name' => 'created_at'],
                ['data' => 'formatted_used_at', 'name' => 'used_at'],
                ['data' => 'action', 'name' => 'action', 'orderable' => false, 'searchable' => false],
            ]" />
    </div>

    <div class="modal fade" id="generateCodeModal" tabindex="-1" aria-labelledby="generateCodeModalLabel"
        aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="generateCodeModalLabel">{{ __('dashboard.wallet_codes.generate_wallet_codes') }}</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <form id="generateCodeForm">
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
                        <div class="mb-3">
                            <label for="balance" class="form-label">{{ __('dashboard.wallet_codes.balance_amount') }}</label>
                            <input type="number" class="form-control" id="balance" step="0.01" min="0.01" required>
                            <div class="form-text">{{ __('dashboard.wallet_codes.balance_help') }}</div>
                        </div>
                        <div class="mb-3">
                            <label for="quantity" class="form-label">{{ __('dashboard.wallet_codes.number_of_codes') }}</label>
                            <input type="number" class="form-control" id="quantity" min="1" max="100" value="1" required>
                            <div class="form-text">{{ __('dashboard.wallet_codes.number_of_codes_help') }}</div>
                        </div>
                        <button type="submit" class="btn btn-primary">
                            <i class="material-icons-outlined">generate</i>
                            {{ __('dashboard.wallet_codes.generate_codes') }}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>

    <div class="modal fade" id="generatedCodesModal" tabindex="-1" aria-labelledby="generatedCodesModalLabel"
        aria-hidden="true">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="generatedCodesModalLabel">{{ __('dashboard.wallet_codes.generate_wallet_codes') }}</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <div class="alert alert-success">
                        <i class="material-icons-outlined">check_circle</i>
                        {{ __('dashboard.wallet_codes.codes_generated_success') }}
                    </div>
                    <div id="generated-codes-list" class="table-responsive"></div>
                    <div class="mt-3">
                        <button class="btn btn-outline-primary" id="copyAllCodes">
                            <i class="material-icons-outlined">content_copy</i>
                            {{ __('dashboard.wallet_codes.copy_all_codes') }}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
@endsection

@push('custom-scripts')
<script>
    $(document).on('TableReady', function() {
        function safeReload() {
            if (window.walletCodesTable && typeof window.walletCodesTable.ajax !== 'undefined') {
                window.walletCodesTable.ajax.reload();
            } else {
                console.warn("walletCodesTable is not ready yet.");
            }
        }

        $('#statusFilter').on('change', function() {
            const status = $(this).val();
            if (window.walletCodesTable) {
                window.walletCodesTable.ajax.url('{{ route('admin.wallet-codes.data') }}?status=' + status).load();
            }
        });

        $('#generateCodeBtn').click(function() {
            $('#generateCodeModal').modal('show');
        });

        $('#generateCodeForm').submit(function(e) {
            e.preventDefault();
            const currency = $('input[name="currency"]:checked').val() || 'USD';
            const formData = {
                balance: $('#balance').val(),
                quantity: $('#quantity').val(),
                currency: currency
            };

            $.ajax({
                url: '{{ route('admin.wallet-codes.store') }}',
                method: 'POST',
                data: formData,
                headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
                success: function(response) {
                    if (response.success) {
                        showToast('success', response.message);
                        $('#generateCodeModal').modal('hide');

                        let codesHtml = '<table class="table table-striped">';
                        codesHtml += '<thead><tr><th>{{ __("dashboard.wallet_codes.code") }}</th><th>{{ __("dashboard.wallet_codes.balance") }}</th></tr></thead><tbody>';
                        response.codes.forEach(function(code) {
                            codesHtml += `<tr><td class="font-monospace">${code.code}</td><td>$${parseFloat(code.balance).toFixed(2)}</td></tr>`;
                        });
                        codesHtml += '</tbody></table>';

                        $('#generated-codes-list').html(codesHtml);
                        $('#generatedCodesModal').modal('show');
                        safeReload();
                    } else {
                        showToast('error', response.message || '{{ __("dashboard.wallet_codes.failed_generate") }}');
                    }
                },
                error: function(xhr) {
                    showToast('error', '{{ __("dashboard.wallet_codes.error_generate") }}');
                }
            });
        });

        $('#copyAllCodes').click(function() {
            const codes = [];
            $('#generated-codes-list tbody tr').each(function() {
                const code = $(this).find('td:first').text();
                codes.push(code);
            });

            const codesText = codes.join('\n');
            navigator.clipboard.writeText(codesText).then(function() {
                showToast('success', '{{ __("dashboard.wallet_codes.all_codes_copied") }}');
            }).catch(function() {
                showToast('error', '{{ __("dashboard.wallet_codes.failed_copy_codes") }}');
            });
        });

        $('#generateCodeModal').on('hidden.bs.modal', function() {
            $('#generateCodeForm')[0].reset();
        });
    });
</script>
@endpush
