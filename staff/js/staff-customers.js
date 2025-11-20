// Staff Customers Page JavaScript

let allCustomers = [];
let filteredCustomers = [];

document.addEventListener('DOMContentLoaded', function() {
    loadCustomers();
    initMobileMenu();
});

// Load all customers
async function loadCustomers() {
    try {
        const response = await fetch('../shared/api/staff.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ action: 'getCustomers' })
        });
        
        const result = await response.json();
        
        if (result.success) {
            allCustomers = result.data;
            filteredCustomers = allCustomers;
            displayCustomers(filteredCustomers);
        } else {
            console.error('Failed to load customers:', result.message);
            showError('Failed to load customers');
        }
    } catch (error) {
        console.error('Error loading customers:', error);
        showError('Error loading customers');
    }
}

// Display customers in table
function displayCustomers(customers) {
    const tbody = document.getElementById('customersTableBody');
    
    if (!customers || customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 2rem; color: #6B7280;">No customers found</td></tr>';
        return;
    }
    
    tbody.innerHTML = customers.map(customer => {
        const hasReading = customer.last_reading_date !== null;
        const statusBadge = hasReading 
            ? '<span class="badge badge-success">Active</span>' 
            : '<span class="badge badge-warning">New</span>';
        
        return `
            <tr>
                <td><strong>${customer.name || 'N/A'}</strong></td>
                <td>${customer.customer_id || 'N/A'}</td>
                <td>${customer.meter_number || 'N/A'}</td>
                <td>${customer.address || 'N/A'}</td>
                <td>${customer.contact_number || 'N/A'}</td>
                <td>${customer.installation_date ? formatDate(customer.installation_date) : 'N/A'}</td>
                <td>${customer.last_reading_date ? formatDate(customer.last_reading_date) : 'No readings yet'}</td>
                <td>${statusBadge}</td>
                <td>
                    <button class="btn btn-primary btn-sm" onclick='viewCustomerDetails(${JSON.stringify(customer)})' style="padding: 6px 12px; font-size: 12px;">
                        View
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Filter customers
function filterCustomers() {
    const searchTerm = document.getElementById('searchCustomer').value.toLowerCase();
    const statusFilter = document.getElementById('filterStatus').value;
    
    filteredCustomers = allCustomers.filter(customer => {
        // Text search filter
        const matchesSearch = !searchTerm || 
            (customer.name && customer.name.toLowerCase().includes(searchTerm)) ||
            (customer.customer_id && customer.customer_id.toLowerCase().includes(searchTerm)) ||
            (customer.meter_number && customer.meter_number.toLowerCase().includes(searchTerm)) ||
            (customer.address && customer.address.toLowerCase().includes(searchTerm));
        
        // Status filter
        let matchesStatus = true;
        if (statusFilter === 'with-reading') {
            matchesStatus = customer.last_reading_date !== null;
        } else if (statusFilter === 'no-reading') {
            matchesStatus = customer.last_reading_date === null;
        }
        
        return matchesSearch && matchesStatus;
    });
    
    displayCustomers(filteredCustomers);
}

// View customer details
function viewCustomerDetails(customer) {
    document.getElementById('detailAccountNo').textContent = customer.customer_id || 'N/A';
    document.getElementById('detailName').textContent = customer.name || 'N/A';
    document.getElementById('detailMeterNo').textContent = customer.meter_number || 'N/A';
    document.getElementById('detailMeterType').textContent = customer.meter_type || 'N/A';
    document.getElementById('detailInstallDate').textContent = customer.installation_date ? formatDate(customer.installation_date) : 'N/A';
    document.getElementById('detailAddress').textContent = customer.address || 'N/A';
    document.getElementById('detailContact').textContent = customer.contact_number || 'N/A';
    document.getElementById('detailEmail').textContent = customer.email || 'N/A';
    document.getElementById('detailLastReading').textContent = customer.last_reading_date ? formatDate(customer.last_reading_date) : 'No readings yet';
    document.getElementById('detailStatus').textContent = customer.status || 'Active';
    
    // Store customer ID for record reading action
    document.getElementById('customerDetailsModal').dataset.customerId = customer.customer_id;
    
    document.getElementById('customerDetailsModal').classList.add('show');
}

// Close customer details modal
function closeCustomerDetailsModal() {
    document.getElementById('customerDetailsModal').classList.remove('show');
}

// Record reading from customer details
function recordReadingFromDetails() {
    const customerId = document.getElementById('customerDetailsModal').dataset.customerId;
    closeCustomerDetailsModal();
    window.location.href = `meter-reading.html?customer=${customerId}`;
}

// Show error message
function showError(message) {
    const tbody = document.getElementById('customersTableBody');
    tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 2rem; color: #ef4444;">${message}</td></tr>`;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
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

// Mobile menu functionality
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

// Logout modal functions
function closeLogoutModal() {
    document.getElementById('logoutModal').classList.remove('show');
}

function confirmLogout() {
    sessionStorage.removeItem('staff');
    sessionStorage.removeItem('staffSession');
    localStorage.removeItem('user');
    window.location.href = '../index.html';
}
