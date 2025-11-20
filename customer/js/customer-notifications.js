// Auto-refresh notifications every 10 seconds
let refreshInterval = null;

// Check customer authentication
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
    loadNotifications(customer.customer_id);
    
    // Set up auto-refresh
    if (refreshInterval) {
        clearInterval(refreshInterval);
    }
    refreshInterval = setInterval(() => {
        loadNotifications(customer.customer_id);
    }, 10000); // Refresh every 10 seconds
}

// Clear interval when page is unloaded
window.addEventListener('beforeunload', () => {
    if (refreshInterval) {
        clearInterval(refreshInterval);
    }
});

// Initialize on page load
checkCustomerAuth();

async function loadNotifications(customerId) {
    try {
        const response = await fetch(`../shared/api/notifications.php?action=customer_notifications&customer_id=${customerId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            displayNotifications(data.data.notifications || []);
        } else {
            displayNotifications([]);
        }
    } catch (error) {
        console.error('Error loading notifications:', error);
        displayNotifications([]);
    }
}

function displayNotifications(notifications) {
    const container = document.getElementById('notificationsList');
    
    if (notifications.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 60px 20px; color: #64748b;">
                <div style="font-size: 48px; margin-bottom: 16px;">🔔</div>
                <p style="font-size: 16px; font-weight: 500; margin-bottom: 8px;">No notifications</p>
                <p style="font-size: 14px;">You're all caught up!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = notifications.map(notif => {
        const typeClass = getNotificationType(notif.type);
        const icon = getNotificationIcon(notif.type);
        const isUnread = notif.status === 'Pending';
        const redirectUrl = getNotificationRedirect(notif);
        
        return `
            <div class="notification-item ${isUnread ? 'unread' : ''}" onclick="handleNotificationClick(${notif.notification_id}, '${redirectUrl}')">
                <div class="notification-icon ${typeClass}">
                    ${icon}
                </div>
                <div class="notification-content">
                    <div class="notification-header">
                        <div class="notification-type">${notif.type}</div>
                        <div class="notification-time">${formatDate(notif.created_at)}</div>
                    </div>
                    <div class="notification-message">${notif.message}</div>
                    ${notif.amount ? `<div class="notification-amount">Amount: ${formatCurrency(notif.amount)}</div>` : ''}
                    ${isUnread ? '<span class="notification-badge">New</span>' : ''}
                </div>
            </div>
        `;
    }).join('');
}

function getNotificationRedirect(notif) {
    // Extract bill ID from message
    const billIdMatch = notif.message.match(/Bill ID: (\w+)/);
    const billId = billIdMatch ? billIdMatch[1] : null;
    
    // Determine redirect based on notification type
    if (notif.type === 'Payment Approved' || notif.type === 'Payment Rejected') {
        return billId ? `bills.html?bill=${billId}` : 'bills.html';
    } else if (notif.type === 'Bill Due' || notif.type === 'Overdue') {
        return billId ? `bills.html?bill=${billId}` : 'bills.html';
    } else if (notif.type === 'Payment Reminder') {
        return 'bills.html';
    } else if (notif.type.includes('payment') || notif.type.includes('Payment')) {
        return 'bills.html';
    }
    
    return 'dashboard.html';
}

async function handleNotificationClick(notificationId, redirectUrl) {
    // Mark as read first
    await markAsRead(notificationId);
    
    // Then redirect
    if (redirectUrl && redirectUrl !== 'dashboard.html') {
        window.location.href = redirectUrl;
    }
}

function getNotificationType(type) {
    // Map notification types to CSS classes
    const typeMap = {
        'Payment Approved': 'success',
        'Payment Rejected': 'danger',
        'Payment Reminder': 'warning',
        'Overdue': 'danger',
        'Bill Due': 'warning',
        'System': 'info'
    };
    return typeMap[type] || 'info';
}

function getNotificationIcon(type) {
    const icons = {
        'Payment Approved': '✅',
        'Payment Rejected': '❌',
        'Payment Reminder': '⏰',
        'Overdue': '🚨',
        'Bill Due': '📅',
        'System': 'ℹ️'
    };
    return icons[type] || '🔔';
}

function formatCurrency(amount) {
    return '₱' + parseFloat(amount).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

async function markAsRead(notificationId) {
    try {
        const response = await fetch('../shared/api/notifications.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                notification_id: notificationId,
                status: 'Sent'
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Update UI immediately without full reload
            const notifElement = document.querySelector(`[onclick*="${notificationId}"]`);
            if (notifElement) {
                notifElement.classList.remove('unread');
                const badge = notifElement.querySelector('.notification-badge');
                if (badge) {
                    badge.remove();
                }
            }
        }
    } catch (error) {
        console.error('Error marking notification as read:', error);
    }
}

async function markAllAsRead() {
    const session = sessionStorage.getItem('customerSession');
    if (!session) return;
    
    const customer = JSON.parse(session);
    
    try {
        // Get all pending notifications
        const response = await fetch(`../shared/api/notifications.php?action=customer_notifications&customer_id=${customer.customer_id}`);
        const data = await response.json();
        
        if (data.success && data.data.notifications) {
            const pendingNotifications = data.data.notifications.filter(n => n.status === 'Pending');
            
            // Mark each as read
            for (const notif of pendingNotifications) {
                await fetch('../shared/api/notifications.php', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        notification_id: notif.notification_id,
                        status: 'Sent'
                    })
                });
            }
            
            // Reload notifications
            loadNotifications(customer.customer_id);
        }
    } catch (error) {
        console.error('Error marking all as read:', error);
    }
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        return 'Today';
    } else if (diffDays === 1) {
        return 'Yesterday';
    } else if (diffDays < 7) {
        return `${diffDays} days ago`;
    } else {
        return date.toLocaleDateString('en-US', {
            month: '2-digit',
            day: '2-digit',
            year: 'numeric'
        });
    }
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
