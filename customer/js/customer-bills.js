// Check customer authentication
checkCustomerAuth();

let allBills = [];
let currentFilter = 'all';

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
    loadBills(customer.customer_id);
}

async function loadBills(customerId) {
    try {
        const response = await fetch(`../shared/api/billing.php?action=customer_bills&customer_id=${customerId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            allBills = data.data.bills || [];
            console.log('✅ Bills loaded:', allBills.length, 'bills');
            if (allBills.length > 0) {
                console.log('📋 Sample bill:', allBills[0].bill_id, '- Status:', allBills[0].status, '- Payment Status:', allBills[0].payment_status);
            }
            updateSummary(data.data.summary || {});
            displayBills();
        } else {
            console.error('Failed to load bills:', data.message);
            allBills = [];
            displayBills();
        }
    } catch (error) {
        console.error('Error loading bills:', error);
        allBills = [];
        displayBills();
    }
}

function showError(message) {
    const table = document.getElementById('billsTable');
    if (table) {
        table.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 40px; color: #ef4444;">
                    ${message}
                </td>
            </tr>
        `;
    }
}

// Remove loadSampleData - all data from database

function updateSummary(summary) {
    document.getElementById('totalOutstanding').textContent = formatCurrency(summary.total_outstanding || 0);
    document.getElementById('overdueBills').textContent = summary.overdue_count || 0;
    document.getElementById('totalBills').textContent = summary.total_count || 0;
}

function displayBills(filter = 'all') {
    currentFilter = filter;
    
    // Update active filter tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.filter === filter) {
            tab.classList.add('active');
        }
    });
    
    // Filter bills
    const filtered = filter === 'all' 
        ? allBills 
        : allBills.filter(bill => bill.status.toLowerCase() === filter);
    
    const table = document.getElementById('billsTable');
    
    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 40px; color: #64748b;">
                    No bills found
                </td>
            </tr>
        `;
        return;
    }
    
    table.innerHTML = filtered.map(bill => {
        // Determine status display based on payment_status first, then bill status
        let statusBadge = '';
        let statusClass = '';
        let statusText = '';
        let showPayButton = false;
        
        // Check payment_status and bill status to determine display
        const billStatus = (bill.status || '').toLowerCase();
        const paymentStatusRaw = bill.payment_status || 'None';
        const paymentStatus = String(paymentStatusRaw).toLowerCase();

        // Debug logging
        console.log('Bill:', bill.bill_id, 'Status:', billStatus, 'Payment Status:', paymentStatusRaw);

        // Priority 1: Check payment_status (case-insensitive)
        if (paymentStatus === 'for verification') {
            statusClass = 'status-verification';
            statusText = 'For Verification';
            showPayButton = false; // No pay button during verification
        } else if (paymentStatus === 'rejected') {
            statusClass = 'status-rejected';
            statusText = 'Payment Rejected';
            showPayButton = true; // Allow resubmission
        } else if (paymentStatus === 'verified' || billStatus === 'paid') {
            // Priority 2: Verified or Paid status
            statusClass = 'status-paid';
            statusText = 'Paid';
            showPayButton = false; // No pay button for paid bills
        } else if (billStatus === 'overdue') {
            // Priority 3: Overdue bills
            statusClass = 'status-overdue';
            statusText = 'Overdue';
            showPayButton = true; // Show pay button ONLY for overdue
        } else if (billStatus === 'pending') {
            // Priority 4: Pending bills
            statusClass = 'status-pending';
            statusText = 'Pending';
            showPayButton = true; // Show pay button ONLY for pending
        } else {
            // Fallback for any other status
            statusClass = 'status-pending';
            statusText = bill.status || 'Pending';
            showPayButton = false; // Don't show pay button for unknown statuses
        }
        
        statusBadge = `<span class="badge ${statusClass}">${statusText}</span>`;
        
        return `
        <tr>
            <td>${bill.bill_id}</td>
            <td>${formatDate(bill.bill_date)}</td>
            <td>${bill.billing_period}</td>
            <td>${bill.previous_reading}</td>
            <td>${bill.current_reading}</td>
            <td>${bill.consumption} m³</td>
            <td>${formatCurrency(bill.amount)}</td>
            <td>${formatDate(bill.due_date)}</td>
            <td>${statusBadge}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewBillDetails('${bill.bill_id}')" style="margin-right: 5px;">
                    View
                </button>
                ${showPayButton ? `
                <button class="btn btn-sm btn-success" onclick="openPaymentModal('${bill.bill_id}')">
                    💳 Pay
                </button>
                ` : ''}
            </td>
        </tr>
        `;
    }).join('');
}

function viewBillDetails(billId) {
    const bill = allBills.find(b => b.bill_id === billId);
    if (!bill) return;
    
    const session = sessionStorage.getItem('customerSession');
    const customer = session ? JSON.parse(session) : { name: 'Customer', customer_id: 'N/A' };
    
    const modal = document.getElementById('billModal');
    const container = document.getElementById('billReceiptContainer');
    
    // Store current bill for printing/saving
    window.currentBill = bill;
    window.currentCustomer = customer;
    
    // Generate consumption chart data (last 6 months)
    const months = ['May', 'June', 'July', 'August', 'September', 'October'];
    const consumption = [20, 18, 22, 24, 21, parseFloat(bill.consumption)];
    const maxConsumption = Math.max(...consumption);
    
    const chartBars = months.map((month, index) => {
        const height = (consumption[index] / maxConsumption) * 80;
        return `
            <div class="chart-bar">
                <div class="chart-bar-fill" style="height: ${height}px;">
                    <span class="chart-bar-value">${consumption[index]}</span>
                </div>
                <span class="chart-bar-label">${month}</span>
            </div>
        `;
    }).join('');
    
    container.innerHTML = `
        <div class="receipt-container" style="max-width: 210mm; margin: 0 auto; padding: 10mm; font-size: 11px;">
            <!-- Header -->
            <div class="receipt-header" style="background: #2563eb; padding: 10px; text-align: center; color: white; margin-bottom: 12px; border-radius: 6px;">
                <h1 style="font-size: 16px; font-weight: bold; margin-bottom: 2px; letter-spacing: 0.5px;">CONDE LABAC RURAL WATERWORKS</h1>
                <p style="font-size: 9px; opacity: 0.95; margin: 0;">2nd Sanitarian Association</p>
            </div>
            
            <!-- Customer Info & Chart Side by Side -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px;">
                <!-- Left: Customer Information -->
                <div>
                    <div style="font-size: 12px; color: #2563eb; font-weight: bold; margin-bottom: 8px; text-transform: uppercase;">CUSTOMER INFORMATION</div>
                    <div style="display: grid; grid-template-columns: 1fr; gap: 8px; padding: 10px; background: #f8f9fa; border-radius: 6px; height: 162px;">
                        <div style="display: flex; flex-direction: column; gap: 3px;">
                            <span style="font-size: 10px; color: #666; font-weight: normal;">Customer Name</span>
                            <span style="font-size: 13px; color: #000; font-weight: 600;">${customer.name}</span>
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 3px;">
                            <span style="font-size: 10px; color: #666; font-weight: normal;">Bill ID</span>
                            <span style="font-size: 13px; color: #2563eb; font-weight: 600;">${bill.bill_id}</span>
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 3px;">
                            <span style="font-size: 10px; color: #666; font-weight: normal;">Bill Period</span>
                            <span style="font-size: 13px; color: #000; font-weight: 600;">${bill.billing_period || 'Nov 2025'}</span>
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 3px;">
                            <span style="font-size: 10px; color: #666; font-weight: normal;">Due Date</span>
                            <span style="font-size: 13px; color: #000; font-weight: 600;">${formatDate(bill.due_date)}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Right: 6-Month Consumption -->
                <div>
                    <div style="font-size: 12px; color: #2563eb; font-weight: bold; margin-bottom: 8px; text-transform: uppercase;">6-MONTH CONSUMPTION</div>
                    <div style="padding: 10px; background: #f8f9fa; border: 1px solid #e5e7eb; border-radius: 6px; height: 162px; display: flex; align-items: center;">
                        <div class="consumption-line-chart" style="width: 100%; height: 140px;">
                            ${chartBars}
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Meter Readings -->
            <div class="receipt-readings">
                <div class="reading-card">
                    <div class="reading-label">Present Reading</div>
                    <div class="reading-value">${parseFloat(bill.current_reading).toFixed(2)}</div>
                    <div class="reading-unit">m³</div>
                </div>
                <div class="reading-card">
                    <div class="reading-label">Previous Reading</div>
                    <div class="reading-value">${parseFloat(bill.previous_reading).toFixed(2)}</div>
                    <div class="reading-unit">m³</div>
                </div>
                <div class="reading-card" style="background: #dbeafe;">
                    <div class="reading-label">This Month</div>
                    <div class="reading-value">${parseFloat(bill.consumption).toFixed(2)}</div>
                    <div class="reading-unit">m³</div>
                </div>
            </div>
            
            <!-- Rate Structure -->
            <div class="receipt-rate-structure">
                <h3 class="rate-structure-title">Rate Structure</h3>
                <table class="rate-table">
                    <tr ${bill.consumption <= 8 ? 'class="applied-rate"' : ''}>
                        <td class="rate-range">0m³ - 8m³</td>
                        <td class="rate-price">₱175 (Flat)</td>
                    </tr>
                    <tr ${bill.consumption > 8 && bill.consumption <= 25 ? 'class="applied-rate"' : ''}>
                        <td class="rate-range">9m³ - 25m³</td>
                        <td class="rate-price">₱25/m³</td>
                    </tr>
                    <tr ${bill.consumption > 25 && bill.consumption <= 45 ? 'class="applied-rate"' : ''}>
                        <td class="rate-range">26m³ - 45m³</td>
                        <td class="rate-price">₱30/m³</td>
                    </tr>
                    <tr ${bill.consumption > 45 && bill.consumption <= 65 ? 'class="applied-rate"' : ''}>
                        <td class="rate-range">46m³ - 65m³</td>
                        <td class="rate-price">₱35/m³</td>
                    </tr>
                    <tr ${bill.consumption > 65 ? 'class="applied-rate"' : ''}>
                        <td class="rate-range">66m³ +</td>
                        <td class="rate-price">₱40/m³</td>
                    </tr>
                </table>
                <div style="margin-top: 10px; text-align: right; font-size: 12px; color: #2563eb;">
                    <strong>Applied Rate:</strong> ₱${(bill.amount / bill.consumption).toFixed(2)}/m³
                </div>
            </div>
            
            <!-- Total Amount -->
            <div class="receipt-total">
                <div class="total-label">Total Amount to Pay</div>
                <div class="total-amount">${formatCurrency(bill.amount)}</div>
            </div>
            
            <!-- Payment Status -->
            <div class="receipt-payment-status">
                <span class="status-badge status-${bill.status.toLowerCase()}">${bill.status}</span>
            </div>
            
            ${bill.status.toLowerCase() === 'pending' ? `
            <div class="receipt-note">
                <strong>Note:</strong> Please disregard if payment has been made. Contact us for inquiries.
            </div>
            ` : ''}
            
            <!-- Footer -->
            <div class="receipt-footer">
                <p>THANK YOU FOR YOUR PROMPT PAYMENT</p>
            </div>
        </div>
    `;
    
    modal.style.display = 'flex';
    modal.classList.add('show');
}

function closeBillModal() {
    const modal = document.getElementById('billModal');
    modal.style.display = 'none';
    modal.classList.remove('show');
}

function printReceipt() {
    // Add print class to body for better print control
    document.body.classList.add('printing-receipt');
    
    // Small delay to ensure styles are applied
    setTimeout(() => {
        window.print();
        
        // Remove print class after print dialog closes
        setTimeout(() => {
            document.body.classList.remove('printing-receipt');
        }, 100);
    }, 100);
}

function saveReceipt() {
    // Trigger print dialog with "Save as PDF" as default option
    printReceipt();
}

// Filter tab event listeners
document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        displayBills(tab.dataset.filter);
    });
});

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

// Payment Functions
function openPaymentModal(billId) {
    const bill = allBills.find(b => b.bill_id === billId);
    if (!bill) return;
    
    // Store current bill for payment processing
    window.currentPaymentBill = bill;
    
    // Populate modal with bill details
    document.getElementById('paymentBillId').textContent = bill.bill_id;
    document.getElementById('paymentBillingPeriod').textContent = bill.billing_period || 'N/A';
    document.getElementById('paymentAmount').textContent = formatCurrency(bill.amount);
    
    // Reset form
    document.getElementById('paymentForm').reset();
    document.getElementById('referenceGroup').style.display = 'none';
    document.getElementById('proofGroup').style.display = 'none';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('referenceNumber').removeAttribute('required');
    document.getElementById('proofOfPayment').removeAttribute('required');
    
    // Show modal
    const modal = document.getElementById('paymentModal');
    modal.style.display = 'flex';
    modal.classList.add('show');
}

function handlePaymentMethodChange() {
    const method = document.getElementById('paymentMethod').value;
    const referenceGroup = document.getElementById('referenceGroup');
    const proofGroup = document.getElementById('proofGroup');
    const referenceInput = document.getElementById('referenceNumber');
    const proofInput = document.getElementById('proofOfPayment');
    const submitBtn = document.querySelector('#paymentModal .modal-footer .btn-success');
    const instructionsDiv = document.getElementById('paymentInstructions');
    
    if (method === 'Cash') {
        referenceGroup.style.display = 'none';
        proofGroup.style.display = 'none';
        referenceInput.removeAttribute('required');
        proofInput.removeAttribute('required');
        
        // Change button text
        if (submitBtn) {
            submitBtn.innerHTML = '✓ Okay';
        }
        
        // Show cash payment instructions
        if (instructionsDiv) {
            instructionsDiv.style.display = 'block';
            instructionsDiv.style.background = '#dbeafe';
            instructionsDiv.style.borderLeft = '4px solid #3b82f6';
            instructionsDiv.style.color = '#1e40af';
            instructionsDiv.innerHTML = `
                <strong>📍 Cash Payment:</strong><br>
                Click "Okay" to view office location and payment instructions.
            `;
        }
    } else if (method === 'GCash' || method === 'Bank Transfer') {
        referenceGroup.style.display = 'block';
        proofGroup.style.display = 'block';
        referenceInput.setAttribute('required', 'required');
        proofInput.setAttribute('required', 'required');
        
        // Change button text back to Process Payment
        if (submitBtn) {
            submitBtn.innerHTML = '💳 Process Payment';
        }
        
        // Show original note
        if (instructionsDiv) {
            instructionsDiv.style.display = 'block';
            instructionsDiv.style.background = '#fffbeb';
            instructionsDiv.style.borderLeft = '4px solid #f59e0b';
            instructionsDiv.style.color = '#92400e';
            instructionsDiv.innerHTML = `
                <strong>Note:</strong> Once you submit this payment, the bill status will be updated to "Paid". Please ensure all information is correct.
            `;
        }
    } else {
        referenceGroup.style.display = 'none';
        proofGroup.style.display = 'none';
        referenceInput.removeAttribute('required');
        proofInput.removeAttribute('required');
        
        // Reset button
        if (submitBtn) {
            submitBtn.innerHTML = '💳 Process Payment';
        }
        
        // Hide instructions
        if (instructionsDiv) {
            instructionsDiv.style.display = 'none';
        }
    }
}

// Handle image preview
document.addEventListener('DOMContentLoaded', function() {
    const proofInput = document.getElementById('proofOfPayment');
    if (proofInput) {
        proofInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    document.getElementById('previewImg').src = e.target.result;
                    document.getElementById('imagePreview').style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        });
    }
});

function closePaymentModal() {
    const modal = document.getElementById('paymentModal');
    modal.style.display = 'none';
    modal.classList.remove('show');
    window.currentPaymentBill = null;
}

async function submitPayment(event) {
    if (event) event.preventDefault();
    
    const bill = window.currentPaymentBill;
    if (!bill) {
        alert('No bill selected for payment');
        return;
    }
    
    const paymentMethod = document.getElementById('paymentMethod').value;
    if (!paymentMethod) {
        alert('Please select a payment method');
        return;
    }
    
    // Handle cash payment differently - show instructions modal
    if (paymentMethod === 'Cash') {
        showCashInstructionsModal(bill);
        return;
    }
    
    // Validate reference number for non-cash payments
    const referenceNumber = document.getElementById('referenceNumber').value;
    if ((paymentMethod === 'GCash' || paymentMethod === 'Bank Transfer') && !referenceNumber) {
        alert('Reference number is required for ' + paymentMethod);
        return;
    }
    
    // Validate proof of payment for non-cash payments
    const proofFile = document.getElementById('proofOfPayment').files[0];
    if ((paymentMethod === 'GCash' || paymentMethod === 'Bank Transfer') && !proofFile) {
        alert('Proof of payment is required for ' + paymentMethod);
        return;
    }
    
    const notes = document.getElementById('paymentNotes').value || '';
    
    // Get customer session
    const session = sessionStorage.getItem('customerSession');
    if (!session) {
        alert('Session expired. Please login again.');
        window.location.href = '../index.html';
        return;
    }
    
    const customer = JSON.parse(session);
    
    try {
        // Show loading state
        const submitBtn = document.querySelector('#paymentModal .modal-footer .btn-success');
        if (submitBtn) {
            submitBtn.textContent = 'Processing...';
            submitBtn.disabled = true;
        }
        
        // Prepare form data with image
        const formData = new FormData();
        formData.append('customer_id', customer.customer_id);
        formData.append('bill_id', bill.bill_id);
        formData.append('type', 'Payment');
        formData.append('amount', bill.amount);
        formData.append('method', paymentMethod);
        formData.append('reference', referenceNumber || 'N/A');
        formData.append('notes', notes);
        
        // Add proof of payment if exists
        if (proofFile) {
            formData.append('proof_of_payment', proofFile);
        }
        
        // Send payment to API
        const response = await fetch('../shared/api/transactions.php', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Close payment modal first
            closePaymentModal();
            
            // Show success modal
            showPaymentSuccessModal(result.data.transaction_id, bill);
            
            // Reload bills immediately to get fresh data from server
            await loadBills(customer.customer_id);
            
            // Force redisplay with current filter
            displayBills(currentFilter);
        } else {
            alert('Payment failed: ' + (result.message || 'Unknown error'));
            if (submitBtn) {
                submitBtn.textContent = '💳 Process Payment';
                submitBtn.disabled = false;
            }
        }
    } catch (error) {
        console.error('Payment error:', error);
        alert('Error processing payment. Please try again.');
        const submitBtn = document.querySelector('#paymentModal .modal-footer .btn-success');
        if (submitBtn) {
            submitBtn.textContent = '💳 Process Payment';
            submitBtn.disabled = false;
        }
    }
}

function showCashInstructionsModal(bill) {
    // Populate cash instructions modal
    document.getElementById('cashBillId').textContent = bill.bill_id;
    document.getElementById('cashBillingPeriod').textContent = bill.billing_period || 'N/A';
    document.getElementById('cashAmount').textContent = formatCurrency(bill.amount);
    
    // Close payment modal
    closePaymentModal();
    
    // Show cash instructions modal
    const modal = document.getElementById('cashInstructionsModal');
    modal.style.display = 'flex';
    modal.classList.add('show');
}

function closeCashInstructionsModal() {
    const modal = document.getElementById('cashInstructionsModal');
    modal.style.display = 'none';
    modal.classList.remove('show');
}

function showPaymentSuccessModal(transactionId, bill) {
    const modal = document.getElementById('paymentSuccessModal');
    const content = modal.querySelector('.modal-content');
    
    content.innerHTML = `
        <div class="modal-header" style="background: #10b981; color: white;">
            <h3 style="margin: 0; color: white;">✓ Payment Submitted Successfully</h3>
            <button onclick="closePaymentSuccessModal()" class="modal-close" style="color: white; opacity: 0.9; font-size: 28px; background: none; border: none; cursor: pointer;">&times;</button>
        </div>
        <div class="modal-body" style="text-align: center;">
            <div style="font-size: 64px; color: #10b981; margin: 20px 0;">✓</div>
            
            <h4 style="color: #065f46; margin-bottom: 15px;">Payment Submitted for Verification</h4>
            
            <div style="background: #d1fae5; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: left;">
                <div style="display: grid; gap: 12px;">
                    <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #a7f3d0;">
                        <span style="color: #065f46; font-weight: 600;">Transaction ID:</span>
                        <span style="color: #047857; font-weight: 700;">${transactionId}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #a7f3d0;">
                        <span style="color: #065f46; font-weight: 600;">Bill ID:</span>
                        <span style="color: #047857; font-weight: 700;">${bill.bill_id}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 8px 0;">
                        <span style="color: #065f46; font-weight: 600;">Amount:</span>
                        <span style="color: #047857; font-weight: 700;">${formatCurrency(bill.amount)}</span>
                    </div>
                </div>
            </div>
            
            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; border-radius: 4px; text-align: left; margin-top: 20px;">
                <div style="font-weight: 600; color: #92400e; margin-bottom: 8px; display: flex; align-items: center; gap: 8px;">
                    <span style="font-size: 20px;">⏳</span>
                    <span>Payment Under Verification</span>
                </div>
                <div style="font-size: 13px; color: #78350f; line-height: 1.6;">
                    Your payment has been submitted and is currently <strong>under review</strong> by our admin team. 
                    You will be notified once the payment is verified and approved. This typically takes 1-2 business days.
                </div>
            </div>
            
            <div style="margin-top: 20px; padding: 12px; background: #dbeafe; border-radius: 6px;">
                <div style="font-size: 13px; color: #1e40af;">
                    💡 <strong>Note:</strong> Keep your reference number and proof of payment for verification purposes.
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button onclick="closePaymentSuccessModal()" class="btn btn-primary" style="width: 100%;">Close</button>
        </div>
    `;
    
    modal.style.display = 'flex';
    modal.classList.add('show');
}

async function closePaymentSuccessModal() {
    const modal = document.getElementById('paymentSuccessModal');
    modal.style.display = 'none';
    modal.classList.remove('show');
    
    // Get customer session and reload bills to ensure latest data
    const session = sessionStorage.getItem('customerSession');
    if (session) {
        const customer = JSON.parse(session);
        await loadBills(customer.customer_id);
        displayBills(currentFilter);
    }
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

// Auto-refresh bills when user returns to the page (helps reflect admin updates)
let _billsRefreshTimer = null;
document.addEventListener('visibilitychange', async function() {
    if (document.visibilityState === 'visible') {
        // Slight delay to avoid rapid reloads
        if (_billsRefreshTimer) clearTimeout(_billsRefreshTimer);
        _billsRefreshTimer = setTimeout(async () => {
            const session = sessionStorage.getItem('customerSession');
            if (session) {
                const customer = JSON.parse(session);
                await loadBills(customer.customer_id);
                displayBills(currentFilter);
            }
        }, 600);
    }
});
