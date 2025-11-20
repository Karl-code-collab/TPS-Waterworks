// Header dropdown functionality
function toggleDropdown(dropdownId) {
    const dropdown = document.getElementById(dropdownId);
    const allDropdowns = document.querySelectorAll('.header-dropdown');
    
    allDropdowns.forEach(d => {
        if (d.id !== dropdownId) {
            d.classList.remove('show');
        }
    });
    
    dropdown.classList.toggle('show');
}

// Close dropdowns when clicking outside
document.addEventListener('click', function(event) {
    if (!event.target.closest('.header-icon-wrapper')) {
        document.querySelectorAll('.header-dropdown').forEach(d => {
            d.classList.remove('show');
        });
    }
});

// Initialize header buttons when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Notification button
    const notificationsBtn = document.getElementById('notificationsBtn');
    if (notificationsBtn) {
        notificationsBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            toggleDropdown('notificationsDropdown');
        });
    }

    // Settings button
    const settingsBtn = document.getElementById('settingsBtn');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            toggleDropdown('settingsDropdown');
        });
    }

    // User profile button
    const userProfileBtn = document.getElementById('userProfileBtn');
    if (userProfileBtn) {
        userProfileBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            toggleDropdown('userDropdown');
        });
    }
});

// Logout functionality
function handleLogout() {
    // Show custom logout modal
    showLogoutModal();
}

function showLogoutModal() {
    // Create modal overlay
    const overlay = document.createElement('div');
    overlay.className = 'logout-modal-overlay';
    overlay.id = 'logoutModalOverlay';
    
    // Create modal content
    const modal = document.createElement('div');
    modal.className = 'logout-modal';
    modal.innerHTML = `
        <div class="logout-modal-header">
            <h3>Confirm Logout</h3>
        </div>
        <div class="logout-modal-body">
            <p>Are you sure you want to logout?</p>
        </div>
        <div class="logout-modal-footer">
            <button class="btn btn-secondary" onclick="closeLogoutModal()">Cancel</button>
            <button class="btn btn-danger" onclick="confirmLogout()">Logout</button>
        </div>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    // Add fade-in animation
    setTimeout(() => {
        overlay.classList.add('show');
    }, 10);
}

function closeLogoutModal() {
    const overlay = document.getElementById('logoutModalOverlay');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => {
            overlay.remove();
        }, 300);
    }
}

function confirmLogout() {
    // Clear session data
    sessionStorage.clear();
    localStorage.removeItem('adminUser');
    
    // Redirect to landing page
    window.location.href = '../index.html';
}

// Mark all notifications as read
function markAllRead() {
    document.querySelectorAll('.dropdown-item.unread').forEach(item => {
        item.classList.remove('unread');
    });
    const badge = document.querySelector('.notification-badge');
    if (badge) badge.style.display = 'none';
}

// Toggle theme
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}
