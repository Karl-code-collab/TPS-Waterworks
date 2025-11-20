// Transactions JavaScript
let transactionsData = [];
let currentTransaction = null;

// Load transactions
async function loadTransactions() {
    try {
        const response = await fetch('../shared/api/transactions.php', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin'
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch transactions');
        }
        
        const result = await response.json();
        
        if (result.success && result.data) {
            transactionsData = result.data;
            renderTransactionsTable(transactionsData);
            updateTransactionStats(transactionsData);
        } else {
            console.warn('No transactions data available');
            transactionsData = [];
            renderTransactionsTable(transactionsData);
            updateTransactionStats(transactionsData);
        }
    } catch (error) {
        console.error('Failed to load transactions:', error);
        showNotification('Failed to load transactions. Please try again.', 'error');
        transactionsData = [];
        renderTransactionsTable(transactionsData);
        updateTransactionStats(transactionsData);
    }
}

// Update transaction statistics
function updateTransactionStats(transactions) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let todayCount = 0;
    let todayInflows = 0;
    let todayOutflows = 0;
    
    transactions.forEach(txn => {
        const txnDate = new Date(txn.date_time);
        txnDate.setHours(0, 0, 0, 0);
        
        if (txnDate.getTime() === today.getTime()) {
            todayCount++;
            const amount = parseFloat(txn.amount) || 0;
            
            if (txn.type === 'Payment' || txn.type === 'Billing') {
                todayInflows += amount;
            } else if (txn.type === 'Refund') {
                todayOutflows += amount;
            }
        }
    });
    
    const netToday = todayInflows - todayOutflows;
    
    // Update UI
    document.getElementById('todayTransactions').textContent = todayCount;
    document.getElementById('todayInflows').textContent = formatCurrency(todayInflows);
    document.getElementById('todayOutflows').textContent = formatCurrency(todayOutflows);
    document.getElementById('netToday').textContent = formatCurrency(netToday);
}

// Render transactions table
function renderTransactionsTable(transactions) {
    const tbody = document.getElementById('transactionsTableBody');
    tbody.innerHTML = '';
    
    if (!transactions || transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: #64748b; padding: 2rem;">No transactions found</td></tr>';
        return;
    }
    
    transactions.forEach(txn => {
        const tr = document.createElement('tr');
        const isInflow = txn.type === 'Payment';
        const isOutflow = txn.type === 'Refund';
        const amountColor = isOutflow ? '#ef4444' : (isInflow ? '#10b981' : '#1e293b');
        
        let typeIcon = '↗';
        if (isInflow) typeIcon = '↗';
        else if (isOutflow) typeIcon = '↙';
        else if (txn.type === 'Billing') typeIcon = '↗';
        else typeIcon = '⚙';
        
        // Determine payment status badge
        let statusBadge = '';
        let actionCell = document.createElement('td');
        
        if (txn.type === 'Payment') {
            const paymentStatus = txn.payment_status || 'Verified';
            if (paymentStatus === 'Verified') {
                statusBadge = '<span class="badge badge-success">✓ VERIFIED</span>';
                actionCell.innerHTML = '<span style="color: #94a3b8;">—</span>';
            } else if (paymentStatus === 'Rejected') {
                statusBadge = '<span class="badge badge-danger">✗ REJECTED</span>';
                actionCell.innerHTML = '<span style="color: #94a3b8;">—</span>';
            } else if (paymentStatus === 'Pending') {
                statusBadge = '<span class="badge badge-warning">⏳ PENDING</span>';
                const btn = document.createElement('button');
                btn.className = 'btn btn-sm btn-primary';
                btn.textContent = 'View Payment';
                btn.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    viewPayment(txn.transaction_id);
                    return false;
                });
                actionCell.appendChild(btn);
            }
        } else {
            statusBadge = '<span style="color: #94a3b8;">—</span>';
            actionCell.innerHTML = '<span style="color: #94a3b8;">—</span>';
        }
        
        tr.innerHTML = `
            <td style="color: #3b82f6; font-weight: 500;">${txn.transaction_id}</td>
            <td><span style="color: ${amountColor};">${typeIcon}</span> ${txn.type}</td>
            <td>${txn.customer_name}</td>
            <td style="font-weight: 600; color: ${amountColor};">${formatCurrency(Math.abs(parseFloat(txn.amount)))}</td>
            <td>${formatDateTime(txn.date_time)}</td>
            <td>${txn.method || 'N/A'}</td>
            <td style="color: #9AA6B2;">${txn.reference || 'N/A'}</td>
            <td>${statusBadge}</td>
        `;
        tr.appendChild(actionCell);
        tbody.appendChild(tr);
    });
}

// View payment details
function viewPayment(transactionId) {
    console.log('Direct viewPayment called with ID:', transactionId);
    
    currentTransaction = transactionsData.find(t => t.transaction_id === transactionId);
    
    if (!currentTransaction) {
        showNotification('Transaction not found', 'error');
        return false;
    }
    
    // Populate modal
    document.getElementById('modalTransactionId').textContent = currentTransaction.transaction_id;
    document.getElementById('modalCustomerName').textContent = currentTransaction.customer_name;
    document.getElementById('modalPaymentMethod').textContent = currentTransaction.method || 'N/A';
    document.getElementById('modalDateTime').textContent = formatDateTime(currentTransaction.date_time);
    document.getElementById('modalReference').textContent = currentTransaction.reference || 'N/A';
    document.getElementById('modalAmount').textContent = formatCurrency(parseFloat(currentTransaction.amount));
    
    // Display proof of payment (use DOM building instead of innerHTML to avoid syntax/encoding issues)
    const proofContainer = document.getElementById('proofContainer');
    proofContainer.innerHTML = '';
    // helper to resolve upload path reliably (handles project folder with spaces)
    function resolveUploadPath(proofPath) {
        if (!proofPath) return proofPath;
        const cleaned = proofPath.replace(/^\/+/, ''); // remove leading slashes
        // Use a server-side proxy to serve files reliably and avoid encoding/path issues
        // The proxy validates the path and streams the file: ../shared/api/file.php?path=uploads/...
        return '../shared/api/file.php?path=' + encodeURIComponent(cleaned);
    }

    if (currentTransaction.proof_of_payment && currentTransaction.proof_of_payment !== 'null') {
        console.log('Transaction proof_of_payment value:', currentTransaction.proof_of_payment);
        const img = document.createElement('img');
        img.alt = 'Proof of Payment';
        img.src = resolveUploadPath(currentTransaction.proof_of_payment);
        console.log('Resolved transaction image src:', img.src);
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        img.style.borderRadius = '8px';
        img.style.border = '2px solid #3b82f6';
        img.style.cursor = 'pointer';
        img.addEventListener('error', function() {
            proofContainer.innerHTML = '<p style="color: #94a3b8; text-align: center;">Image failed to load</p>';
        });
        console.log('Proof image URL:', img.src);
        img.addEventListener('click', function() {
            window.open(img.src, '_blank');
        });

        const caption = document.createElement('div');
        caption.style.marginTop = '10px';
        caption.style.fontSize = '12px';
        caption.style.color = '#64748b';
        caption.textContent = '📷 Click image to view full size';

        const wrapper = document.createElement('div');
        wrapper.style.textAlign = 'center';
        wrapper.style.background = '#f8fafc';
        wrapper.style.padding = '10px';
        wrapper.style.borderRadius = '6px';
        wrapper.style.border = '1px dashed #cbd5e1';
        wrapper.style.display = 'inline-block';
        wrapper.appendChild(img);
        wrapper.appendChild(caption);

        proofContainer.appendChild(wrapper);
    } else {
        proofContainer.innerHTML = '<p style="color: #94a3b8; text-align: center; padding: 40px;">No proof of payment uploaded</p>';
    }
    
    // Show modal
    const modal = document.getElementById('paymentVerificationModal');
    if (!modal) {
        console.error('Modal element not found');
        if (window.showAlertModal) {
            showAlertModal('Error', 'Modal element not found in page');
        } else {
            alert('Error: Modal element not found in page');
        }
        return false;
    }
    // Add 'active' class for CSS compatibility
    modal.classList.add('active');
    modal.style.display = 'flex';
    modal.style.opacity = '1';
    document.body.style.overflow = 'hidden';
    console.log('Modal displayed successfully');

        // Ensure approve/reject buttons work
        const approveBtn = document.getElementById('approvePaymentBtn');
        if (approveBtn) {
            approveBtn.onclick = approvePayment;
        }
        const rejectBtn = document.getElementById('rejectPaymentBtn');
        if (rejectBtn) {
            rejectBtn.onclick = rejectPayment;
        }
    return true;
}

// Close payment modal
function closePaymentModal() {
    console.log('Closing modal');
    const modal = document.getElementById('paymentVerificationModal');
    if (modal) {
        modal.style.display = 'none';
        modal.classList.remove('active');
        document.body.style.overflow = ''; // Re-enable scrolling
    }
    currentTransaction = null;
}

// Approve payment
async function approvePayment() {
    if (!currentTransaction) return;
    showConfirmModal(
        'Approve Payment',
        `Are you sure you want to <b>APPROVE</b> this payment of <span style="color:#10b981;">${formatCurrency(parseFloat(currentTransaction.amount))}</span> from <b>${currentTransaction.customer_name}</b>?`,
        async () => {
            try {
                const response = await fetch('../shared/api/transactions.php', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        transaction_id: currentTransaction.transaction_id,
                        payment_status: 'Verified'
                    })
                });
                const result = await response.json();
                if (result.success) {
                    showNotification('Payment approved successfully!', 'success');
                    closePaymentModal();
                    loadTransactions();
                } else {
                    // If permissions issue, fetch session debug info to help diagnose
                    if (result.message && result.message.toLowerCase().includes('insufficient')) {
                        try {
                            const dbg = await fetch('../shared/api/session_debug.php', { credentials: 'include' });
                            const dbgJson = await dbg.json();
                            console.error('Session debug:', dbgJson);
                            if (window.showAlertModal) {
                                showAlertModal('Insufficient permissions', 'Session details were logged to console for debugging.');
                            } else {
                                alert('Insufficient permissions. Session details were logged to console for debugging.');
                            }
                        } catch (e) {
                            console.error('Failed to fetch session debug:', e);
                            showNotification('Insufficient permissions and failed to retrieve session debug info', 'error');
                        }
                    } else {
                        showNotification(result.message || 'Failed to approve payment', 'error');
                    }
                }
            } catch (error) {
                console.error('Error approving payment:', error);
                showNotification('Failed to approve payment. Please try again.', 'error');
            }
        }
    );
}

// Reject payment
async function rejectPayment() {
    if (!currentTransaction) return;
    showInputModal(
        'Reject Payment',
        `Please provide a reason for <b>REJECTING</b> this payment of <span style="color:#ef4444;">${formatCurrency(parseFloat(currentTransaction.amount))}</span> from <b>${currentTransaction.customer_name}</b>:`,
        'Enter rejection reason...',
        async (reason) => {
            if (!reason || reason.trim() === '') {
                showNotification('Rejection reason is required', 'error');
                return;
            }
            showConfirmModal(
                'Confirm Rejection',
                `Are you sure you want to <b>REJECT</b> this payment?`,
                async () => {
                    try {
                        const response = await fetch('../shared/api/transactions.php', {
                            method: 'PUT',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            credentials: 'include',
                            body: JSON.stringify({
                                transaction_id: currentTransaction.transaction_id,
                                payment_status: 'Rejected',
                                rejection_reason: reason.trim()
                            })
                        });
                        const result = await response.json();
                        if (result.success) {
                            showNotification('Payment rejected successfully!', 'success');
                            closePaymentModal();
                            loadTransactions();
                        } else {
                                if (result.message && result.message.toLowerCase().includes('insufficient')) {
                                    try {
                                        const dbg = await fetch('../shared/api/session_debug.php', { credentials: 'include' });
                                        const dbgJson = await dbg.json();
                                        console.error('Session debug:', dbgJson);
                                            if (window.showAlertModal) {
                                                showAlertModal('Insufficient permissions', 'Session details were logged to console for debugging.');
                                            } else {
                                                alert('Insufficient permissions. Session details were logged to console for debugging.');
                                            }
                                    } catch (e) {
                                        console.error('Failed to fetch session debug:', e);
                                        showNotification('Insufficient permissions and failed to retrieve session debug info', 'error');
                                    }
                                } else {
                                    showNotification(result.message || 'Failed to reject payment', 'error');
                                }
                        }
                    } catch (error) {
                        console.error('Error rejecting payment:', error);
                        showNotification('Failed to reject payment. Please try again.', 'error');
                    }
                }
            );
        }
    );
}

// Initialize

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing...');
    loadTransactions();
    // Setup modal close on overlay click and ESC key
    const modal = document.getElementById('paymentVerificationModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            // Only close if the click is directly on the modal overlay itself
            if (e.target === modal) {
                closePaymentModal();
            }
        });
    }
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closePaymentModal();
        }
    });
});

// Simple notification function
function showNotification(message, type = 'info') {
    // Use shared alert modal when available for nicer popups
    const titleMap = {
        'success': 'Success',
        'error': 'Error',
        'info': 'Notice',
        'warning': 'Warning'
    };
    const title = titleMap[type] || 'Notice';
    if (window.showAlertModal) {
        showAlertModal(title, message);
    } else {
        alert(message);
    }
}
