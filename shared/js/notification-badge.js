// Global notification badge system for customer portal
// Auto-refresh notification count every 15 seconds

let notificationRefreshInterval;

function initNotificationBadge() {
    const session = sessionStorage.getItem('customerSession');
    if (!session) return;
    
    const customer = JSON.parse(session);
    
    // Initial load
    updateNotificationBadge(customer.customer_id);
    
    // Set up auto-refresh
    if (notificationRefreshInterval) {
        clearInterval(notificationRefreshInterval);
    }
    notificationRefreshInterval = setInterval(() => {
        updateNotificationBadge(customer.customer_id);
    }, 15000); // Refresh every 15 seconds
}

async function updateNotificationBadge(customerId) {
    try {
        const response = await fetch(`../shared/api/notifications.php?action=customer_notifications&customer_id=${customerId}`);
        const data = await response.json();
        
        if (data.success && data.data.notifications) {
            const unreadCount = data.data.notifications.filter(n => n.status === 'Pending').length;
            
            // Update badge in sidebar
            const notifLink = document.querySelector('.nav-item[href="notifications.html"]');
            if (notifLink) {
                let badge = notifLink.querySelector('.notification-count-badge');
                
                if (unreadCount > 0) {
                    if (!badge) {
                        badge = document.createElement('span');
                        badge.className = 'notification-count-badge';
                        notifLink.appendChild(badge);
                    }
                    badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
                } else {
                    if (badge) {
                        badge.remove();
                    }
                }
            }
        }
    } catch (error) {
        console.error('Error updating notification badge:', error);
    }
}

// Clear interval when page is unloaded
window.addEventListener('beforeunload', () => {
    if (notificationRefreshInterval) {
        clearInterval(notificationRefreshInterval);
    }
});

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initNotificationBadge();
});
