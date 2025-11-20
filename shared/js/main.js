// Main JavaScript - Common Functions
const API_BASE = 'api/';

// Check authentication
function checkAuth() {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (!user && !window.location.pathname.includes('index.html')) {
        window.location.href = 'index.html';
        return null;
    }
    return user;
}

// Initialize user avatar
function initUserAvatar() {
    const user = checkAuth();
    if (user) {
        const avatar = document.getElementById('userAvatar');
        if (avatar) {
            const initials = user.name.split(' ').map(n => n[0]).join('').substring(0, 2);
            avatar.textContent = initials;
        }
    }
}

// Logout function - show confirmation modal
async function logout() {
    const logoutModal = document.getElementById('logoutModal');
    if (logoutModal) {
        logoutModal.classList.add('show');
    }
}

// Cancel logout
function cancelLogout() {
    const logoutModal = document.getElementById('logoutModal');
    if (logoutModal) {
        logoutModal.classList.remove('show');
    }
}

// Confirm logout
async function confirmLogout() {
    try {
        // Call logout API to destroy session
        const response = await fetch('../shared/api/auth.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            body: JSON.stringify({ action: 'logout' })
        });
        
        // Clear local storage
        localStorage.removeItem('user');
        sessionStorage.removeItem('customer');
        
        // Redirect to index page
        window.location.href = '../index.html';
    } catch (error) {
        console.error('Logout error:', error);
        // Still clear local storage and redirect even if API call fails
        localStorage.removeItem('user');
        sessionStorage.removeItem('customer');
        window.location.href = '../index.html';
    }
}

// Format currency
function formatCurrency(amount) {
    return '₱' + parseFloat(amount).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PH', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
}

// Format datetime
function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-PH', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

// API call helper
async function apiCall(endpoint, method = 'GET', data = null) {
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        }
    };
    
    if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(API_BASE + endpoint, options);
        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        return { success: false, message: 'Network error' };
    }
}

// Show notification
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'success' ? '#10b981' : '#ef4444'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initUserAvatar();
    initMobileMenu();
    initHeaderDropdowns();
    initUserProfile();
});

// Initialize header dropdowns
function initHeaderDropdowns() {
    const notificationBtn = document.getElementById('notificationBtn');
    const settingsBtn = document.getElementById('settingsBtn');
    const profileBtn = document.getElementById('profileBtn');
    
    const notificationDropdown = document.getElementById('notificationDropdown');
    const settingsDropdown = document.getElementById('settingsDropdown');
    const profileDropdown = document.getElementById('profileDropdown');
    
    // Close all dropdowns
    function closeAllDropdowns() {
        if (notificationDropdown) notificationDropdown.classList.remove('show');
        if (settingsDropdown) settingsDropdown.classList.remove('show');
        if (profileDropdown) profileDropdown.classList.remove('show');
    }
    
    // Toggle notification dropdown
    if (notificationBtn && notificationDropdown) {
        notificationBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            const isOpen = notificationDropdown.classList.contains('show');
            closeAllDropdowns();
            if (!isOpen) {
                notificationDropdown.classList.add('show');
                // Mark notifications as read
                setTimeout(() => {
                    const badge = document.getElementById('notificationBadge');
                    if (badge) badge.style.display = 'none';
                    const unreadItems = notificationDropdown.querySelectorAll('.notification-item.unread');
                    unreadItems.forEach(item => item.classList.remove('unread'));
                }, 1000);
            }
        });
    }
    
    // Toggle settings dropdown
    if (settingsBtn && settingsDropdown) {
        settingsBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            const isOpen = settingsDropdown.classList.contains('show');
            closeAllDropdowns();
            if (!isOpen) {
                settingsDropdown.classList.add('show');
            }
        });
    }
    
    // Toggle profile dropdown
    if (profileBtn && profileDropdown) {
        profileBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            const isOpen = profileDropdown.classList.contains('show');
            closeAllDropdowns();
            if (!isOpen) {
                profileDropdown.classList.add('show');
            }
        });
    }
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.header-icon-wrapper')) {
            closeAllDropdowns();
        }
    });
}

// Initialize user profile info
function initUserProfile() {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (user) {
        const userName = document.getElementById('userName');
        const userRole = document.getElementById('userRole');
        const userAvatarDropdown = document.getElementById('userAvatarDropdown');
        
        if (userName) userName.textContent = user.name;
        if (userRole) userRole.textContent = user.role || 'Administrator';
        
        if (userAvatarDropdown) {
            const initials = user.name.split(' ').map(n => n[0]).join('').substring(0, 2);
            userAvatarDropdown.textContent = initials;
        }
    }
}

// Mobile menu toggle
function initMobileMenu() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    
    if (mobileMenuToggle && sidebar && sidebarOverlay) {
        mobileMenuToggle.addEventListener('click', function() {
            sidebar.classList.toggle('mobile-open');
            sidebarOverlay.classList.toggle('show');
        });
        
        sidebarOverlay.addEventListener('click', function() {
            sidebar.classList.remove('mobile-open');
            sidebarOverlay.classList.remove('show');
        });
        
        // Close menu when clicking a nav item on mobile
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', function() {
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('mobile-open');
                    sidebarOverlay.classList.remove('show');
                }
            });
        });
    }
}
