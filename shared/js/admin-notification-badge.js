// Admin notification badge system
// Auto-refresh notification count every 10 seconds for pending payment verifications

let adminNotificationRefreshInterval;

function initAdminNotificationBadge() {
    // Check if user is logged in
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!user.user_id) return;
    
    // Initial load
    updateAdminNotificationBadge();
    
    // Set up auto-refresh
    if (adminNotificationRefreshInterval) {
        clearInterval(adminNotificationRefreshInterval);
    }
    adminNotificationRefreshInterval = setInterval(() => {
        updateAdminNotificationBadge();
    }, 10000); // Refresh every 10 seconds
}

async function updateAdminNotificationBadge() {
    try {
        const response = await fetch('../shared/api/notifications.php');
        const data = await response.json();
        
        if (data.success && data.data) {
            // Count pending notifications (payments awaiting verification)
            const pendingCount = data.data.notifications ? 
                data.data.notifications.filter(n => n.status === 'Pending').length : 0;
            
            // Update badge in sidebar
            const notifLink = document.querySelector('.nav-item[href="notifications.html"]');
            if (notifLink) {
                let badge = notifLink.querySelector('.admin-notification-count-badge');
                
                if (pendingCount > 0) {
                    if (!badge) {
                        badge = document.createElement('span');
                        badge.className = 'admin-notification-count-badge';
                        notifLink.appendChild(badge);
                    }
                    badge.textContent = pendingCount > 99 ? '99+' : pendingCount;
                } else {
                    if (badge) {
                        badge.remove();
                    }
                }
            }
        }
    } catch (error) {
        console.error('Error updating admin notification badge:', error);
    }
}

// Clear interval when page is unloaded
window.addEventListener('beforeunload', () => {
    if (adminNotificationRefreshInterval) {
        clearInterval(adminNotificationRefreshInterval);
    }
});

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initAdminNotificationBadge();
});
