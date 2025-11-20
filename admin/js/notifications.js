// Notifications JavaScript
let notificationsData = [];
let lastNotificationCount = 0;
let autoRefreshInterval = null;

// Small helper to escape HTML for safe insertion into title/text
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Load notifications
async function loadNotifications() {
    try {
        const response = await fetch('../shared/api/notifications.php', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include'
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch notifications');
        }
        
        const result = await response.json();
        
        if (result.success && result.data) {
            notificationsData = result.data.notifications || [];
            
            // Check for new notifications and show alert
            if (lastNotificationCount > 0 && notificationsData.length > lastNotificationCount) {
                const newCount = notificationsData.length - lastNotificationCount;
                showNewNotificationAlert(newCount);
                
                // Play notification sound (optional)
                playNotificationSound();
            }
            
            lastNotificationCount = notificationsData.length;
            
            // Update stats cards
            if (result.data.stats) {
                updateNotificationStats(result.data.stats);
            }
            
            renderNotifications(notificationsData);
        } else {
            console.warn('No notifications data available');
            notificationsData = [];
            renderNotifications(notificationsData);
        }
    } catch (error) {
        console.error('Failed to load notifications:', error);
        showNotification('Failed to load notifications. Please try again.', 'error');
        notificationsData = [];
        renderNotifications(notificationsData);
    }
}

// Show new notification alert
function showNewNotificationAlert(count) {
    const alertDiv = document.createElement('div');
    alertDiv.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
        font-weight: 500;
    `;
    alertDiv.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 20px;">🔔</span>
            <span>${count} new payment${count > 1 ? 's' : ''} received!</span>
        </div>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        alertDiv.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => alertDiv.remove(), 300);
    }, 5000);
}

// Play notification sound
function playNotificationSound() {
    // Create a simple beep sound using Web Audio API
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (e) {
        // Silently fail if audio not supported
        console.log('Audio notification not supported');
    }
}

// Start auto-refresh for real-time updates
function startAutoRefresh() {
    // Refresh every 10 seconds
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }
    
    autoRefreshInterval = setInterval(() => {
        loadNotifications();
    }, 10000); // 10 seconds
}

// Stop auto-refresh
function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

// Update notification stats
function updateNotificationStats(stats) {
    // Total notifications
    const totalElement = document.querySelector('.stats-card:nth-child(1) .card-value');
    if (totalElement) {
        totalElement.textContent = stats.total || 0;
    }
    
    // Pending reminders
    const pendingElement = document.querySelector('.stats-card:nth-child(2) .card-value');
    if (pendingElement) {
        pendingElement.textContent = stats.pending || 0;
    }
    
    // Sent today
    const sentElement = document.querySelector('.stats-card:nth-child(3) .card-value');
    if (sentElement) {
        sentElement.textContent = stats.sent_today || 0;
    }
    
    // Calculate success rate
    const successRate = stats.total > 0 ? ((stats.total - stats.pending) / stats.total * 100).toFixed(1) : 0;
    const successElement = document.querySelector('.stats-card:nth-child(4) .card-value');
    if (successElement) {
        successElement.textContent = successRate + '%';
    }
}



// Render notifications
function renderNotifications(notifications) {
    const container = document.getElementById('notificationsContainer');
    container.innerHTML = '';
    
    if (!notifications || notifications.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 3rem; color: #64748b;"><p style="font-size: 16px; margin-bottom: 0.5rem;">No notifications found</p><p style="font-size: 14px;">Notifications will appear here when system events occur</p></div>';
        return;
    }
    
    notifications.forEach(notif => {
        const notifCard = document.createElement('div');
        notifCard.className = 'notification-card';
        
        // Check if it's a payment verification notification
        const isPaymentNotification = notif.type === 'Payment Verification' || 
                                      (notif.message && notif.message.includes('New payment received'));
        
        // Determine icon and colors based on notification type
        let iconBg = '#e0f2fe'; // light blue
        let iconSymbol = '💳';
        let statusBadge = '';
        let statusColor = '';
        
        if (isPaymentNotification && notif.status === 'Pending') {
            iconBg = '#dbeafe';
            iconSymbol = '💳';
            statusBadge = '⚠️ NEEDS VERIFICATION';
            statusColor = '#f59e0b';
        } else if (notif.status === 'Completed') {
            iconBg = '#d1fae5';
            iconSymbol = '✓';
        }
        
        // Extract bill ID from notification message
        const billMatch = notif.message.match(/Bill ID: (\w+)/);
        const billId = billMatch ? billMatch[1] : '';

        // Build action button if payment needs verification
        let actionButton = '';
        if (isPaymentNotification && notif.status === 'Pending') {
            actionButton = `
                <button class="verify-btn" onclick="viewPaymentDetails('${notif.notification_id}', '${billId}', '${notif.customer_id}')">
                    👁️ View & Verify Payment
                </button>
            `;
        }

        // Shorten message for preview and provide full message on hover
        const fullMessage = (notif.message || '').replace(/\n/g, ' ');
        const previewMessage = fullMessage.length > 180 ? fullMessage.slice(0, 180) + '…' : fullMessage;

        // Show amount as clickable link that opens verification modal (matches admin dashboard style)
        const amountHtml = notif.amount ? `<a href="#" class="notification-amount-link" onclick="viewPaymentDetails('${notif.notification_id}', '${billId}', '${notif.customer_id}'); return false;">Amount: ${formatCurrency(parseFloat(notif.amount))}</a>` : '';

        notifCard.innerHTML = `
            <div class="notification-icon-box" style="background: ${iconBg};">
                <span style="font-size: 24px;">${iconSymbol}</span>
            </div>
            <div class="notification-details">
                <div class="notification-header-row">
                    <div class="customer-name">${notif.customer_name || 'System Notification'}</div>
                    ${amountHtml}
                </div>
                <div class="notification-message" title="${escapeHtml(fullMessage)}">${escapeHtml(previewMessage)}</div>
                <div class="notification-footer">
                    <span class="notification-time">${formatDateTime(notif.created_at)}</span>
                    ${statusBadge ? `<span class="status-badge" style="background: ${statusColor};">${statusBadge}</span>` : ''}
                </div>
                ${actionButton}
            </div>
        `;
        
        container.appendChild(notifCard);
    });
}


// View payment details and verification modal
async function viewPaymentDetails(notificationId, billId, customerId) {
    try {
        console.log('Searching for transaction:', { notificationId, billId, customerId });
        
        // Fetch transaction details directly (include credentials so session is recognized)
        const response = await fetch('../shared/api/transactions.php', { credentials: 'include' });
        const result = await response.json();
        
        console.log('Transactions API response:', result);
        
        if (!result.success) {
            alert('Failed to load transactions. Please make sure you are logged in as admin.');
            return;
        }
        
        if (!result.data || result.data.length === 0) {
            alert('No transactions found in the system.');
            return;
        }
        
        console.log('All transactions:', result.data);
        console.log('Looking for customer_id:', customerId);
        
        // Find all payment transactions for this customer
        const customerPayments = result.data.filter(t => {
            console.log('Checking transaction:', t.transaction_id, 'customer_id:', t.customer_id, 'type:', t.type);
            return String(t.customer_id) === String(customerId) && t.type === 'Payment';
        });
        
        console.log('Customer payments found:', customerPayments);
        
        if (customerPayments.length === 0) {
            alert('No payment transactions found for this customer.\n\nCustomer ID: ' + customerId + '\nBill ID: ' + billId + '\n\nPlease check if the payment was properly submitted.');
            return;
        }
        
        // Get the most recent transaction (transactions are ordered by date DESC)
        const transaction = customerPayments[0];
        
        console.log('Selected transaction:', transaction);
        
        // Show modal with payment details
        showPaymentVerificationModal(transaction, billId, notificationId);
        
    } catch (error) {
        console.error('Error fetching payment details:', error);
        alert('Failed to load payment details.\n\nError: ' + error.message + '\n\nPlease check the browser console (F12) for more details.');
    }
}

// Show payment verification modal
function showPaymentVerificationModal(transaction, billId, notificationId) {
    console.log('Creating verification modal for transaction:', transaction);
    
    // Remove any existing modal first
    const existingModal = document.getElementById('paymentVerificationModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'paymentVerificationModal';
    
    const hasProof = transaction.proof_of_payment && transaction.proof_of_payment.trim() !== '' && transaction.proof_of_payment !== 'null';
    
    console.log('Transaction proof_of_payment:', transaction.proof_of_payment);
    console.log('Has proof:', hasProof);
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 800px;">
            <div class="modal-header" style="background: #3b82f6; color: white;">
                <h3 style="margin: 0; color: white;">💳 Payment Verification</h3>
                <button onclick="closePaymentVerificationModal()" class="modal-close" style="color: white; opacity: 0.9;">&times;</button>
            </div>
            <div class="modal-body" style="max-height: 600px; overflow-y: auto;">
                <!-- Transaction Details -->
                <div style="margin-bottom: 25px;">
                    <h4 style="font-size: 16px; margin-bottom: 15px; color: #1e293b; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">
                        📋 Transaction Information
                    </h4>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                        <div>
                            <div style="font-size: 11px; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Transaction ID</div>
                            <div style="font-size: 15px; font-weight: 600; color: #2563eb;">${transaction.transaction_id}</div>
                        </div>
                        <div>
                            <div style="font-size: 11px; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Customer Name</div>
                            <div style="font-size: 15px; font-weight: 600;">${transaction.customer_name || 'N/A'}</div>
                        </div>
                        <div>
                            <div style="font-size: 11px; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Payment Method</div>
                            <div style="font-size: 15px; font-weight: 600;">${transaction.method || 'N/A'}</div>
                        </div>
                        <div>
                            <div style="font-size: 11px; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Date & Time</div>
                            <div style="font-size: 15px; font-weight: 600;">${formatDateTime(transaction.date_time)}</div>
                        </div>
                        <div>
                            <div style="font-size: 11px; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Reference Number</div>
                            <div style="font-size: 15px; font-weight: 600; color: #2563eb;">${transaction.reference || 'N/A'}</div>
                        </div>
                        <div>
                            <div style="font-size: 11px; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Amount Paid</div>
                            <div style="font-size: 18px; font-weight: 700; color: #10b981;">${formatCurrency(transaction.amount)}</div>
                        </div>
                    </div>
                </div>
                
                ${hasProof ? `
                <!-- Payment Proof -->
                <div style="margin-bottom: 25px;">
                    <h4 style="font-size: 16px; margin-bottom: 15px; color: #1e293b; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">
                        📄 Proof of Payment
                    </h4>
                    <div id="modalProof_${transaction.transaction_id}" style="text-align: center; background: #f8f9fa; padding: 20px; border-radius: 8px; border: 2px dashed #cbd5e1;">
                        <!-- Image will be inserted here -->
                    </div>
                </div>
                ` : `
                <div style="margin-bottom: 25px;">
                    <h4 style="font-size: 16px; margin-bottom: 15px; color: #1e293b; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">
                        📄 Proof of Payment
                    </h4>
                    <div style="text-align: center; background: #fef3c7; padding: 30px; border-radius: 8px; border: 2px dashed #fbbf24;">
                        <div style="font-size: 48px; margin-bottom: 10px;">💵</div>
                        <div style="font-size: 16px; font-weight: 600; color: #92400e; margin-bottom: 5px;">Cash Payment</div>
                        <div style="font-size: 13px; color: #92400e;">No proof of payment uploaded</div>
                    </div>
                </div>
                `}
                
                <!-- Verification Checklist -->
                <div style="padding: 15px; background: #dbeafe; border-left: 4px solid #3b82f6; border-radius: 4px; margin-bottom: 20px;">
                    <div style="font-weight: 600; margin-bottom: 10px; color: #1e40af; font-size: 14px;">✓ Verification Checklist:</div>
                    <div style="font-size: 13px; color: #1e40af; line-height: 1.8;">
                        ${hasProof ? `
                        • Verify reference number matches the receipt image<br>
                        • Confirm the amount paid is correct (${formatCurrency(transaction.amount)})<br>
                        • Check payment date matches the receipt<br>
                        • Ensure receipt is clear and readable
                        ` : `
                        • Verify customer paid in cash at the office<br>
                        • Confirm the amount received (${formatCurrency(transaction.amount)})<br>
                        • Check physical receipt was issued
                        `}
                    </div>
                </div>
            </div>
            <div class="modal-footer" style="display: flex; justify-content: space-between; gap: 10px;">
                <button onclick="closePaymentVerificationModal()" class="btn btn-secondary" style="flex: 1;">
                    ← Close
                </button>
                <button onclick="rejectPaymentFromModal('${notificationId}', '${billId}', '${transaction.transaction_id}')" 
                        class="btn btn-danger" style="flex: 1;">
                    ✗ Reject Payment
                </button>
                <button onclick="approvePaymentFromModal('${notificationId}', '${billId}', '${transaction.transaction_id}')" 
                        class="btn btn-success" style="flex: 1;">
                    ✓ Approve Payment
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Force a reflow to ensure the modal is in the DOM
    modal.offsetHeight;
    
    // Show the modal with animation
    setTimeout(() => {
        modal.classList.add('show');
        modal.style.display = 'flex';
    }, 10);
    
    // Insert image via DOM to avoid innerHTML encoding issues
    function resolveUploadPath(proofPath) {
        if (!proofPath) return proofPath;
        const cleaned = proofPath.replace(/^\/+/, '');
        // Use server-side proxy to avoid path/encoding issues
        return '../shared/api/file.php?path=' + encodeURIComponent(cleaned);
    }

    if (hasProof) {
        try {
            const proofDiv = document.getElementById(`modalProof_${transaction.transaction_id}`);
            if (proofDiv) {
                const img = document.createElement('img');
                img.alt = 'Payment Proof';
                img.src = resolveUploadPath(transaction.proof_of_payment);
                img.style.maxWidth = '100%';
                img.style.maxHeight = '450px';
                img.style.borderRadius = '8px';
                img.style.border = '2px solid #e5e7eb';
                img.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
                img.style.cursor = 'pointer';
                img.addEventListener('error', function() {
                    proofDiv.innerHTML = '<div style="padding: 30px; color: #dc2626; font-size: 14px;">⚠️ Image not found<br><small style="color:#64748b;">The proof of payment file is missing from the server.</small></div>';
                });
                img.addEventListener('click', function() { window.open(img.src, '_blank'); });
                proofDiv.appendChild(img);
                const caption = document.createElement('div');
                caption.style.marginTop = '10px';
                caption.style.fontSize = '12px';
                caption.style.color = '#64748b';
                caption.textContent = '📷 Click image to view full size';
                proofDiv.appendChild(caption);
                console.log('Notification modal proof image URL:', img.src);
            }
        } catch (err) {
            console.error('Failed to insert proof image into modal:', err);
        }
    }

    console.log('Modal created and shown');
}

function closePaymentVerificationModal() {
    const modal = document.getElementById('paymentVerificationModal');
    if (modal) {
        modal.classList.remove('show');
        modal.style.display = 'none';
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// View payment proof (old function - now redirects to new modal)
async function viewPaymentProof(notificationId, billId, customerId) {
    await viewPaymentDetails(notificationId, billId, customerId);
}

// Approve payment
async function approvePayment(notificationId, billId) {
    if (!confirm('Are you sure you want to approve this payment?')) {
        return;
    }
    
    await updatePaymentStatus(notificationId, 'Completed', 'approved');
}

async function approvePaymentFromModal(notificationId, billId, transactionId) {
    showConfirmModal(
        'CONFIRM PAYMENT APPROVAL',
        `<div style="margin-bottom: 15px;">
            <div style="font-size: 14px; margin-bottom: 8px;"><strong>Transaction ID:</strong> ${transactionId}</div>
            <div style="font-size: 14px; margin-bottom: 15px;"><strong>Bill ID:</strong> ${billId}</div>
            <div style="font-size: 14px; font-weight: 600; margin-bottom: 8px;">This action will:</div>
            <div style="padding-left: 15px;">
                <div style="color: #10b981; margin: 5px 0;">✓ Mark the bill as PAID</div>
                <div style="color: #10b981; margin: 5px 0;">✓ Set payment status to VERIFIED</div>
                <div style="color: #10b981; margin: 5px 0;">✓ Update the paid date</div>
            </div>
        </div>`,
        async () => {
            closePaymentVerificationModal();
            await updatePaymentStatus(notificationId, 'Completed', 'approved');
        }
    );
}

// Reject payment
async function rejectPayment(notificationId, billId) {
    const reason = prompt('Please enter rejection reason:');
    if (!reason) {
        return;
    }
    
    await updatePaymentStatus(notificationId, 'Sent', 'rejected', reason);
}

async function rejectPaymentFromModal(notificationId, billId, transactionId) {
    showInputModal(
        'REJECT PAYMENT',
        `<div style="margin-bottom: 15px;">
            <div style="font-size: 14px; margin-bottom: 8px;"><strong>Transaction ID:</strong> ${transactionId}</div>
            <div style="font-size: 14px; margin-bottom: 15px;"><strong>Bill ID:</strong> ${billId}</div>
            <div style="font-size: 14px; color: #64748b; margin-bottom: 10px;">Please enter the reason for rejection:</div>
            <div style="font-size: 12px; color: #94a3b8;">(This message will be sent to the customer)</div>
        </div>`,
        'Enter rejection reason...',
        async (reason) => {
            if (!reason || reason.trim() === '') {
                showAlertModal('Error', 'A reason is required to reject a payment.');
                return;
            }
            
            showConfirmModal(
                'CONFIRM REJECTION',
                `<div style="margin-bottom: 15px;">
                    <div style="font-size: 14px; margin-bottom: 8px;"><strong>Reason:</strong> ${reason}</div>
                    <div style="font-size: 14px; font-weight: 600; margin: 15px 0 8px 0;">This action will:</div>
                    <div style="padding-left: 15px;">
                        <div style="color: #ef4444; margin: 5px 0;">✗ Set payment status to REJECTED</div>
                        <div style="color: #ef4444; margin: 5px 0;">✗ Reset bill status to PENDING</div>
                        <div style="color: #ef4444; margin: 5px 0;">✗ Send notification to customer</div>
                    </div>
                </div>`,
                async () => {
                    closePaymentVerificationModal();
                    await updatePaymentStatus(notificationId, 'Sent', 'rejected', reason);
                }
            );
        }
    );
}

// Update payment status
async function updatePaymentStatus(notificationId, status, action, reason = '') {
    try {
        const requestBody = {
            notification_id: notificationId,
            status: status
        };
        
        // Add reason if rejecting
        if (reason) {
            requestBody.reason = reason;
        }
        
        console.log('Updating payment status:', requestBody);
        
        const response = await fetch('../shared/api/notifications.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(requestBody)
        });
        
        const result = await response.json();
        console.log('Update response:', result);
        
        if (result.success) {
            const message = action === 'approved' 
                ? '✓ Payment has been approved and verified!' 
                : `✗ Payment has been rejected. Reason: ${reason}`;
            
            showAlertModal('Success', message);
            loadNotifications(); // Reload to show updated status
        } else {
            if (result.message && result.message.toLowerCase().includes('insufficient')) {
                try {
                    const dbgResp = await fetch('../shared/api/session_debug.php', { credentials: 'include' });
                    const dbgJson = await dbgResp.json();
                    console.error('Session debug:', dbgJson);
                    showAlertModal('Error', 'Insufficient permissions. Session debug logged to console.');
                } catch (e) {
                    console.error('Failed to fetch session debug:', e);
                    showAlertModal('Error', 'Insufficient permissions and failed to retrieve debug info.');
                }
            } else {
                showAlertModal('Error', 'Failed to update payment status: ' + (result.message || 'Unknown error'));
            }
        }
    } catch (error) {
        console.error('Error updating payment status:', error);
        showAlertModal('Error', 'Failed to update payment status. Please try again.');
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadNotifications();
    
    // Start auto-refresh for real-time notifications
    startAutoRefresh();
    
    // Stop auto-refresh when page is hidden (battery saving)
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
            stopAutoRefresh();
        } else {
            startAutoRefresh();
            loadNotifications(); // Refresh immediately when page becomes visible
        }
    });
});

// The modal helper functions are provided in `shared/js/modals.js` instead of being declared here.

