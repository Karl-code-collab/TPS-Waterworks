// Staff Meter Reading Page JavaScript

let allCustomers = [];
let todaysReadings = [];

document.addEventListener('DOMContentLoaded', function() {
    loadCustomers();
    loadTodaysReadings();
    setTodayDate();
    initMobileMenu();
    checkURLParams();
});

// Check URL parameters for pre-selected customer
function checkURLParams() {
    const urlParams = new URLSearchParams(window.location.search);
    const customerId = urlParams.get('customer');
    
    if (customerId) {
        setTimeout(() => {
            const select = document.getElementById('customerSelect');
            select.value = customerId;
            loadCustomerInfo();
        }, 500);
    }
}

// Set today's date as default
function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('billingDate').value = today;
}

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
            populateCustomerDropdown();
        } else {
            console.error('Failed to load customers:', result.message);
        }
    } catch (error) {
        console.error('Error loading customers:', error);
    }
}

// Populate customer dropdown
function populateCustomerDropdown() {
    const select = document.getElementById('customerSelect');
    select.innerHTML = '<option value="">-- Select Customer --</option>';
    
    allCustomers.forEach(customer => {
        const option = document.createElement('option');
        option.value = customer.customer_id;
        option.textContent = `${customer.name} - ${customer.customer_id}`;
        option.dataset.accountNumber = customer.customer_id;
        option.dataset.meterNumber = customer.meter_number || 'N/A';
        option.dataset.lastReading = customer.last_reading || '0';
        select.appendChild(option);
    });
}

// Load customer info when selected
function loadCustomerInfo() {
    const select = document.getElementById('customerSelect');
    const selectedOption = select.options[select.selectedIndex];
    
    if (selectedOption.value) {
        document.getElementById('accountNumber').value = selectedOption.dataset.accountNumber || '';
        document.getElementById('meterNumber').value = selectedOption.dataset.meterNumber || '';
        document.getElementById('previousReading').value = selectedOption.dataset.lastReading || '0';
        document.getElementById('presentReading').value = '';
        document.getElementById('consumption').value = '';
        document.getElementById('totalAmount').textContent = '₱0.00';
        
        // Focus on present reading input
        document.getElementById('presentReading').focus();
    } else {
        resetFormFields();
    }
}

// Calculate consumption and amount
function calculateConsumption() {
    const previous = parseFloat(document.getElementById('previousReading').value) || 0;
    const present = parseFloat(document.getElementById('presentReading').value) || 0;
    const consumption = present - previous;
    
    if (consumption >= 0) {
        document.getElementById('consumption').value = consumption.toFixed(2);
        
        // Formula: ₱175 minimum (covers up to 8 m³) + (₱25 × consumption above 8 m³)
        let amount = 175;
        if (consumption > 8) {
            const chargeableConsumption = consumption - 8;
            amount = 175 + (chargeableConsumption * 25);
        }
        
        document.getElementById('totalAmount').textContent = `₱${amount.toFixed(2)}`;
    } else {
        document.getElementById('consumption').value = '0.00';
        document.getElementById('totalAmount').textContent = '₱0.00';
    }
}

// Submit reading
async function submitReading(event) {
    event.preventDefault();
    
    const consumption = parseFloat(document.getElementById('consumption').value) || 0;
    
    if (consumption < 0) {
        showNotification('Present reading must be greater than previous reading', 'error');
        return;
    }
    
    const formData = {
        action: 'recordMeterReading',
        customer_id: document.getElementById('customerSelect').value,
        account_number: document.getElementById('accountNumber').value,
        previous_reading: document.getElementById('previousReading').value,
        present_reading: document.getElementById('presentReading').value,
        consumption: consumption,
        billing_date: document.getElementById('billingDate').value,
        edit_mode: false
    };
    
    const submitButton = document.getElementById('submitButton');
    submitButton.disabled = true;
    submitButton.innerHTML = '<span style="font-size: 18px;">⏳</span> Saving...';
    
    try {
        const response = await fetch('../shared/api/staff.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            document.getElementById('successModal').classList.add('show');
            resetForm();
            loadTodaysReadings();
        } else {
            showNotification(result.message || 'Failed to save reading', 'error');
        }
    } catch (error) {
        console.error('Error saving reading:', error);
        showNotification('Error saving reading', 'error');
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = '<span style="font-size: 18px;">💾</span> Save Reading';
    }
}

// Load today's readings
async function loadTodaysReadings() {
    try {
        const response = await fetch('../shared/api/staff.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ action: 'getRecentReadings' })
        });
        
        const result = await response.json();
        
        if (result.success) {
            const today = new Date().toISOString().split('T')[0];
            todaysReadings = result.data.filter(reading => {
                const readingDate = new Date(reading.billing_date).toISOString().split('T')[0];
                return readingDate === today;
            });
            displayTodaysReadings();
        }
    } catch (error) {
        console.error('Error loading today\'s readings:', error);
    }
}

// Display today's readings
function displayTodaysReadings() {
    const tbody = document.getElementById('todaysReadingsTable');
    
    if (todaysReadings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem; color: #6B7280;">No readings recorded today</td></tr>';
        return;
    }
    
    tbody.innerHTML = todaysReadings.map(reading => {
        const time = new Date(reading.billing_date).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
        const consumption = parseFloat(reading.consumption);
        let amount = 175;
        if (consumption > 8) {
            amount = 175 + ((consumption - 8) * 25);
        }
        
        return `
            <tr>
                <td>${time}</td>
                <td><strong>${reading.customer_name}</strong></td>
                <td>${reading.account_number}</td>
                <td>${parseFloat(reading.previous_reading).toFixed(2)} m³</td>
                <td>${parseFloat(reading.present_reading).toFixed(2)} m³</td>
                <td><strong>${parseFloat(reading.consumption).toFixed(2)} m³</strong></td>
                <td style="color: #059669; font-weight: 700;">₱${amount.toFixed(2)}</td>
            </tr>
        `;
    }).join('');
}

// Reset form
function resetForm() {
    document.getElementById('meterReadingForm').reset();
    resetFormFields();
    setTodayDate();
    document.getElementById('customerSelect').focus();
}

// Reset form fields
function resetFormFields() {
    document.getElementById('accountNumber').value = '';
    document.getElementById('meterNumber').value = '';
    document.getElementById('previousReading').value = '';
    document.getElementById('presentReading').value = '';
    document.getElementById('consumption').value = '';
    document.getElementById('totalAmount').textContent = '₱0.00';
}

// Close success modal
function closeSuccessModal() {
    document.getElementById('successModal').classList.remove('show');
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
