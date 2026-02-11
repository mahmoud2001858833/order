@push('plugin-scripts')
    <script src="https://cdn.datatables.net/1.11.5/js/jquery.dataTables.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.bootstrap5.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.responsive.min.js"></script>
    <script src="https://cdn.datatables.net/buttons/2.2.2/js/dataTables.buttons.min.js"></script>
    <script src="https://cdn.datatables.net/buttons/2.2.2/js/buttons.html5.min.js"></script>
@endpush

@push('plugin-styles')
    <link href="https://cdn.datatables.net/1.11.5/css/jquery.dataTables.min.css" rel="stylesheet" />
    <link href="https://cdn.datatables.net/1.11.5/css/responsive.dataTables.min.css" rel="stylesheet" />
    <link href="https://cdn.datatables.net/buttons/2.2.2/css/buttons.dataTables.min.css" rel="stylesheet" />
@endpush

@extends('layouts.app')

@section('content')

<div class="mb-4">
    <a href="{{ url()->previous() }}" class="btn btn-outline-secondary">
        <i class="fas fa-arrow-left"></i> Back
    </a>
</div>

<div class="d-flex justify-content-between align-items-center mb-4">
    <h4 class="mb-0">Payment Transactions</h4>
    <div class="d-flex align-items-center gap-2">
        <span class="badge bg-primary"><i class="fas fa-user"></i> {{ $user->name }}</span>
        <a href="{{ route('admin.profile.payment.export', $user->id) }}" class="btn btn-success btn-sm">
            <i class="fas fa-download"></i> Export All Payments
        </a>
    </div>
</div>

<div class="row g-4">
    <div class="col-12">
        <x-data-table
            title="Payment Transactions"
            table-id="transactions-table"
            fetch-url="{{ route('admin.profile.payment.data', $user->id) }}"
            :columns="['ID', 'User', 'Invoice ID', 'Gateway', 'Amount', 'Status', 'Transaction Ref', 'Payment Type', 'Created At', 'Actions']"
            :columns-config="[
                ['data' => 'id', 'name' => 'id'],
                ['data' => 'user', 'name' => 'user'],
                ['data' => 'invoice_id', 'name' => 'invoice_id'],
                ['data' => 'gateway', 'name' => 'gateway'],
                ['data' => 'amount', 'name' => 'amount'],
                ['data' => 'status', 'name' => 'status'],
                ['data' => 'transaction_ref', 'name' => 'transaction_ref'],
                ['data' => 'payment_type', 'name' => 'payment_type'],
                ['data' => 'created_at', 'name' => 'created_at'],
                ['data' => 'actions', 'name' => 'actions', 'orderable' => false, 'searchable' => false]
            ]"
          
        />
    </div>
</div>

<!-- Invoice Modal -->
<div class="modal fade" id="invoiceModal" tabindex="-1" aria-labelledby="invoiceModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-xl">
        <div class="modal-content">
            <div class="modal-header bg-primary text-white">
                <h5 class="modal-title" id="invoiceModalLabel">
                    <i class="fas fa-file-invoice me-2"></i>Invoice Details
                </h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4" id="invoiceModalBody">
                <div class="text-center py-4">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    <p class="mt-2 text-muted">Loading invoice details...</p>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-success" id="exportInvoiceBtn" style="display: none;">
                    <i class="fas fa-download me-1"></i> Export Invoice
                </button>
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                    <i class="fas fa-times me-1"></i> Close
                </button>
            </div>
        </div>
    </div>
</div>

@endsection

@push('custom-scripts')
<script>
$(document).on('TableReady', function() {
    // Initialize Bootstrap modal
  const invoiceModal = new bootstrap.Modal(document.getElementById('invoiceModal'));
    let currentInvoiceId = null;
    let currentUserId = {{ $user->id }}; // Store the user ID

    // View Invoice Button Click
      $(document).on('click', '.view-invoice-btn', function() {
        var invoiceId = $(this).data('invoice-id');
        currentInvoiceId = invoiceId;
        
        // Reset and show loading state
        $('#invoiceModalBody').html(`
            <div class="text-center py-4">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="mt-2 text-muted">Loading invoice details...</p>
            </div>
        `);
        
        // Hide export button until data is loaded
        $('#exportInvoiceBtn').hide();
        
        invoiceModal.show();
        
        $.ajax({
            url: '{{ route("admin.profile.payment.invoice.view", ["userId" => $user->id, "invoiceId" => ":invoiceId"]) }}'.replace(':invoiceId', invoiceId),
            type: 'GET',
            success: function(response) {
                if (response.success) {
                    $('#invoiceModalBody').html(renderInvoiceDetails(response.invoice));
                    $('#exportInvoiceBtn').show();
                } else {
                    $('#invoiceModalBody').html(`
                        <div class="alert alert-danger d-flex align-items-center" role="alert">
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            <div>Error loading invoice details</div>
                        </div>
                    `);
                    $('#exportInvoiceBtn').hide();
                }
            },
            error: function(xhr) {
                $('#invoiceModalBody').html(`
                    <div class="alert alert-danger d-flex align-items-center" role="alert">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        <div>Error loading invoice details. Please try again.</div>
                    </div>
                `);
                $('#exportInvoiceBtn').hide();
            }
        });
    });

    // Export Invoice Button Click
   $('#exportInvoiceBtn').on('click', function() {
        if (currentInvoiceId) {
            var url = '{{ route("admin.profile.payment.export.invoice", ["userId" => $user->id, "invoiceId" => ":invoiceId"]) }}';        
            url = url.replace(':invoiceId', currentInvoiceId);
            window.location.href = url;
        }
    });

    // Render Invoice Details
    function renderInvoiceDetails(invoice) {
        // Extract payment type from session metadata through transactions
        let paymentType = 'N/A';
        
        // Check if invoice has transactions with network payment sessions
        if (invoice.transactions && invoice.transactions.length > 0) {
            for (let transaction of invoice.transactions) {
                if (transaction.network_payment_session && transaction.network_payment_session.metadata) {
                    try {
                        const metadata = typeof transaction.network_payment_session.metadata === 'string' 
                            ? JSON.parse(transaction.network_payment_session.metadata)
                            : transaction.network_payment_session.metadata;
                        paymentType = metadata.payment_type || 'N/A';
                        break; // Use the first found payment type
                    } catch (e) {
                        console.error('Error parsing metadata:', e);
                    }
                }
            }
        }

        return `
            <div class="invoice-details">
                <div class="row mb-4">
                    <div class="col-md-8">
                        <h6 class="border-bottom pb-2 mb-3 text-primary">
                            <i class="fas fa-info-circle me-2"></i>Invoice Information
                        </h6>
                        <div class="row">
                            <div class="col-sm-6">
                                <table class="table table-sm table-borderless">
                                    <tr><th class="text-muted">ID:</th><td class="fw-bold">#${invoice.id}</td></tr>
                                    <tr><th class="text-muted">Phone:</th><td>${invoice.user ? invoice.user.phone : 'N/A'}</td></tr>
                                    <tr><th class="text-muted">Amount:</th><td class="fw-bold text-success">${formatCurrency(invoice.amount)} ${invoice.currency ? invoice.currency.code : ''}</td></tr>
                                </table>
                            </div>
                            <div class="col-sm-6">
                                <table class="table table-sm table-borderless">
                                    <tr><th class="text-muted">Payment Type:</th><td><span class="badge bg-info">${paymentType}</span></td></tr>
                                    <tr><th class="text-muted">Status:</th><td><span class="badge bg-${getInvoiceStatusBadge(invoice.status)}">${invoice.status.toUpperCase()}</span></td></tr>
                                    <tr><th class="text-muted">Paid At:</th><td>${invoice.paid_at ? formatDateTime(invoice.paid_at) : 'N/A'}</td></tr>
                                    <tr><th class="text-muted">Gateway:</th><td>${invoice.payment_gateway ? invoice.payment_gateway.name : 'N/A'}</td></tr>
                                </table>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <h6 class="border-bottom pb-2 mb-3 text-primary">
                            <i class="fas fa-road me-2"></i>Trip Information
                        </h6>
                        <table class="table table-sm table-borderless">
                            <tr><th class="text-muted">Trip ID:</th><td>${invoice.trip ? invoice.trip.id : 'N/A'}</td></tr>
                            <tr><th class="text-muted">Created:</th><td>${formatDateTime(invoice.created_at)}</td></tr>
                        </table>
                    </div>
                </div>
                
                ${invoice.transactions && invoice.transactions.length > 0 ? `
                <div class="row">
                    <div class="col-12">
                        <h6 class="border-bottom pb-2 mb-3 text-primary">
                            <i class="fas fa-exchange-alt me-2"></i>Related Transactions
                        </h6>
                        <div class="table-responsive">
                            <table class="table table-sm table-hover">
                                <thead class="table-light">
                                    <tr>
                                        <th>Transaction ID</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                        <th>Reference</th>
                                        <th>Payment Type</th>
                                        <th>Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${invoice.transactions.map(transaction => {
                                        let transactionPaymentType = 'N/A';
                                        if (transaction.network_payment_session && transaction.network_payment_session.metadata) {
                                            try {
                                                const metadata = typeof transaction.network_payment_session.metadata === 'string' 
                                                    ? JSON.parse(transaction.network_payment_session.metadata)
                                                    : transaction.network_payment_session.metadata;
                                                transactionPaymentType = metadata.payment_type || 'N/A';
                                            } catch (e) {
                                                console.error('Error parsing metadata:', e);
                                            }
                                        }
                                        
                                        return `
                                        <tr>
                                            <td><span class="text-muted">#</span>${transaction.id}</td>
                                            <td class="fw-bold">${formatCurrency(transaction.amount)}</td>
                                            <td><span class="badge bg-${getStatusBadge(transaction.status)}">${transaction.status.toUpperCase()}</span></td>
                                            <td><code class="text-sm">${transaction.transaction_reference || 'N/A'}</code></td>
                                            <td><span class="badge bg-secondary">${transactionPaymentType}</span></td>
                                            <td class="text-muted small">${formatDateTime(transaction.created_at)}</td>
                                        </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
                ` : '<p class="text-muted text-center py-3">No related transactions found.</p>'}
            </div>
        `;
    }

    // Utility functions
    function formatCurrency(amount) {
        return parseFloat(amount).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function formatDateTime(dateString) {
        return new Date(dateString).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function getStatusBadge(status) {
        const statusMap = {
            'completed': 'success',
            'success': 'success',
            'pending': 'warning',
            'failed': 'danger',
            'cancelled': 'danger',
            'refunded': 'info'
        };
        return statusMap[status?.toLowerCase()] || 'secondary';
    }

    function getInvoiceStatusBadge(status) {
        const statusMap = {
            'paid': 'success',
            'pending': 'warning',
            'cancelled': 'danger',
            'overdue': 'danger',
            'draft': 'secondary'
        };
        return statusMap[status?.toLowerCase()] || 'secondary';
    }
});
</script>
@endpush