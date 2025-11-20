// Check customer authentication
checkCustomerAuth();

let allPayments = [];

function checkCustomerAuth() {
    const session = sessionStorage.getItem('customerSession');
    if (!session) {
        window.location.href = '../index.html';
        return;
    }
    
    const customer = JSON.parse(session);
    if (document.getElementById('headerCustomerName')) {
        document.getElementById('headerCustomerName').textContent = customer.name;
    }
    loadPayments(customer.customer_id);
}

async function loadPayments(customerId) {
    try {
        const response = await fetch(`../shared/api/transactions.php?action=customer_payments&customer_id=${customerId}`);
        const data = await response.json();
        
        if (data.success) {
            allPayments = data.payments;
            updateSummary(data.summary);
            displayPayments(allPayments);
        }
    } catch (error) {
        console.error('Error loading payments:', error);
    }
}

function updateSummary(summary) {
    document.getElementById('totalPaid').textContent = formatCurrency(summary.total_paid || 0);
    document.getElementById('lastPaymentDate').textContent = summary.last_payment 
        ? formatDate(summary.last_payment) 
        : '--';
    document.getElementById('totalTransactions').textContent = summary.total_count || 0;
}

function displayPayments(payments) {
    const table = document.getElementById('paymentsTable');
    
    if (payments.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px; color: #64748b;">
                    No payment history found
                </td>
            </tr>
        `;
        return;
    }
    
    table.innerHTML = payments.map(payment => `
        <tr>
            <td>${payment.transaction_id}</td>
            <td>${formatDate(payment.transaction_date)}</td>
            <td>${formatCurrency(payment.amount)}</td>
            <td>${payment.payment_method}</td>
            <td>${payment.bill_reference || 'N/A'}</td>
            <td><span class="badge badge-success">Completed</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewReceipt('${payment.transaction_id}')">
                    View Receipt
                </button>
            </td>
        </tr>
    `).join('');
}

function viewReceipt(transactionId) {
    const payment = allPayments.find(p => p.transaction_id === transactionId);
    if (!payment) return;
    
    const session = sessionStorage.getItem('customerSession');
    const customer = session ? JSON.parse(session) : { name: 'Customer', customer_id: 'N/A' };
    
    const modal = document.getElementById('receiptModal');
    const container = document.getElementById('receiptContainer');
    
    // Store current payment for printing/saving
    window.currentPayment = payment;
    window.currentCustomer = customer;
    
    container.innerHTML = `
        <div class="receipt-container">
            <!-- Header -->
            <div class="receipt-header">
                <p class="receipt-title">PAYMENT RECEIPT</p>
                <h1 class="receipt-company-name">CONDE LABAC RURAL WATERWORKS</h1>
                <p class="receipt-subtitle">2nd Sanitarian Association</p>
            </div>
            
            <!-- Receipt Info -->
            <div class="receipt-info-grid">
                <div class="receipt-info-group">
                    <h3>Customer Information</h3>
                    <div class="receipt-info-item">
                        <span class="receipt-info-label">Customer Name</span>
                        <span class="receipt-info-value">${customer.name}</span>
                    </div>
                    <div class="receipt-info-item">
                        <span class="receipt-info-label">Account Number</span>
                        <span class="receipt-info-value">${customer.customer_id}</span>
                    </div>
                </div>
                
                <div class="receipt-info-group">
                    <h3>Transaction Details</h3>
                    <div class="receipt-info-item">
                        <span class="receipt-info-label">Transaction ID</span>
                        <span class="receipt-info-value">${payment.transaction_id}</span>
                    </div>
                    <div class="receipt-info-item">
                        <span class="receipt-info-label">Payment Date</span>
                        <span class="receipt-info-value">${formatDate(payment.transaction_date)}</span>
                    </div>
                    <div class="receipt-info-item">
                        <span class="receipt-info-label">Payment Method</span>
                        <span class="receipt-info-value">${payment.payment_method}</span>
                    </div>
                    <div class="receipt-info-item">
                        <span class="receipt-info-label">Bill Reference</span>
                        <span class="receipt-info-value">${payment.bill_reference || 'N/A'}</span>
                    </div>
                </div>
            </div>
            
            <!-- Amount Paid -->
            <div class="receipt-total" style="background: #dbeafe; border: 2px solid #2563eb; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
                <div style="font-size: 14px; color: #2563eb; font-weight: bold; text-transform: uppercase; margin-bottom: 5px;">
                    Amount Paid
                </div>
                <div style="font-size: 36px; font-weight: bold; color: #2563eb;">
                    ${formatCurrency(payment.amount)}
                </div>
            </div>
            
            <!-- Payment Status -->
            <div style="text-align: center; margin: 20px 0;">
                <span class="status-badge" style="display: inline-block; padding: 8px 20px; border-radius: 20px; font-size: 13px; font-weight: 600; text-transform: uppercase; background: #d1fae5; color: #065f46;">
                    PAID
                </span>
            </div>
            
            <!-- Footer -->
            <div style="text-align: center; padding-top: 20px; border-top: 2px solid #e5e7eb; font-size: 11px; color: #666;">
                <p>THANK YOU FOR YOUR PAYMENT</p>
                <p style="margin-top: 10px;">This is an official receipt. Please keep for your records.</p>
            </div>
        </div>
    `;
    
    modal.style.display = 'flex';
}

function closeReceiptModal() {
    document.getElementById('receiptModal').style.display = 'none';
}

function printReceipt() {
    window.print();
}

function saveReceipt() {
    const payment = window.currentPayment;
    const customer = window.currentCustomer;
    
    if (!payment) {
        alert('No receipt to save');
        return;
    }
    
    // Create a new window for the receipt
    const printWindow = window.open('', '', 'width=800,height=600');
    const receiptContent = document.getElementById('receiptContainer').innerHTML;
    
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Payment Receipt - ${payment.transaction_id}</title>
            <style>
                body {
                    margin: 0;
                    padding: 20px;
                    font-family: Arial, sans-serif;
                }
                ${document.querySelector('style').textContent}
                .status-badge {
                    display: inline-block;
                    padding: 8px 20px;
                    border-radius: 20px;
                    font-size: 13px;
                    font-weight: 600;
                    text-transform: uppercase;
                }
            </style>
        </head>
        <body>
            ${receiptContent}
            <script>
                window.onload = function() {
                    window.print();
                };
            </script>
        </body>
        </html>
    `);
    
    printWindow.document.close();
}

function formatCurrency(amount) {
    return '₱' + parseFloat(amount).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function logout() {
    const logoutModal = document.getElementById('logoutModal');
    if (logoutModal) {
        logoutModal.classList.add('show');
    }
}

function cancelLogout() {
    const logoutModal = document.getElementById('logoutModal');
    if (logoutModal) {
        logoutModal.classList.remove('show');
    }
}

function confirmLogout() {
    sessionStorage.removeItem('customerSession');
    sessionStorage.removeItem('customer');
    localStorage.removeItem('user');
    window.location.href = '../index.html';
}

// Mobile menu toggle
document.addEventListener('DOMContentLoaded', function() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    
    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', function() {
            sidebar.classList.toggle('mobile-open');
            sidebarOverlay.classList.toggle('show');
        });
    }
    
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', function() {
            sidebar.classList.remove('mobile-open');
            sidebarOverlay.classList.remove('show');
        });
    }
});
