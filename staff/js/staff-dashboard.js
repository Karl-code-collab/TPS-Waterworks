// Staff Dashboard JavaScript
document.addEventListener('DOMContentLoaded', function() {
    checkStaffAuth();
    loadDashboardData();
    loadRecentReadings();
    loadCustomers();
    initMobileMenu();
    setTodayDate();
});

// Set today's date as default
function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('billingDate').value = today;
}

// Check staff authentication
function checkStaffAuth() {
    const staff = sessionStorage.getItem('staff');
    if (!staff) {
        // In production, redirect to login
        // window.location.href = '../index.html';
        console.log('Staff not authenticated - using sample data');
    } else {
        const staffData = JSON.parse(staff);
        document.getElementById('headerStaffName').textContent = staffData.name || 'Staff User';
    }
}

// Load dashboard data from backend
async function loadDashboardData() {
    try {
        const response = await fetch('../shared/api/staff.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ action: 'getDashboardStats' })
        });
        
        const result = await response.json();
        
        if (result.success) {
            const data = result.data;
            
            // Update readings today
            document.getElementById('readingsToday').textContent = data.readingsToday;
            const readingsTodayChange = document.querySelector('.card:nth-child(1) .card-change');
            if (data.readingsYesterday > 0) {
                const change = ((data.readingsToday - data.readingsYesterday) / data.readingsYesterday) * 100;
                if (change > 0) {
                    readingsTodayChange.textContent = `+${change.toFixed(1)}% vs yesterday`;
                    readingsTodayChange.style.color = '#10b981';
                } else if (change < 0) {
                    readingsTodayChange.textContent = `${change.toFixed(1)}% vs yesterday`;
                    readingsTodayChange.style.color = '#ef4444';
                } else {
                    readingsTodayChange.textContent = 'Same as yesterday';
                    readingsTodayChange.style.color = '#64748b';
                }
            } else {
                readingsTodayChange.textContent = data.readingsToday > 0 ? 'First readings' : 'No readings yet';
                readingsTodayChange.style.color = '#64748b';
            }
            
            // Update pending readings
            document.getElementById('pendingReadings').textContent = data.pendingReadings;
            const pendingChange = document.querySelector('.card:nth-child(2) .card-change');
            if (data.pendingReadings === 0) {
                pendingChange.textContent = 'All complete!';
                pendingChange.style.color = '#10b981';
            } else if (data.pendingReadings <= 5) {
                pendingChange.textContent = 'Almost done';
                pendingChange.style.color = '#10b981';
            } else if (data.pendingReadings <= 15) {
                pendingChange.textContent = 'In progress';
                pendingChange.style.color = '#f59e0b';
            } else {
                pendingChange.textContent = 'Needs attention';
                pendingChange.style.color = '#ef4444';
            }
            
            // Update total customers
            document.getElementById('totalCustomers').textContent = data.totalCustomers;
            const customersChange = document.querySelector('.card:nth-child(3) .card-change');
            if (data.totalCustomersLastMonth > 0) {
                const newCustomers = data.totalCustomers - data.totalCustomersLastMonth;
                if (newCustomers > 0) {
                    customersChange.textContent = `+${newCustomers} new this month`;
                    customersChange.style.color = '#10b981';
                } else if (newCustomers < 0) {
                    customersChange.textContent = `${newCustomers} this month`;
                    customersChange.style.color = '#ef4444';
                } else {
                    customersChange.textContent = 'No change';
                    customersChange.style.color = '#64748b';
                }
            } else {
                customersChange.textContent = 'Active accounts';
                customersChange.style.color = '#64748b';
            }
            
            // Update average consumption
            document.getElementById('avgConsumption').textContent = data.avgConsumption + ' m³';
            const consumptionChange = document.querySelector('.card:nth-child(4) .card-change');
            if (data.avgConsumptionLastMonth > 0) {
                const change = ((data.avgConsumption - data.avgConsumptionLastMonth) / data.avgConsumptionLastMonth) * 100;
                if (change > 0) {
                    consumptionChange.textContent = `+${change.toFixed(1)}% vs last month`;
                    consumptionChange.style.color = '#ef4444';
                } else if (change < 0) {
                    consumptionChange.textContent = `${change.toFixed(1)}% vs last month`;
                    consumptionChange.style.color = '#10b981';
                } else {
                    consumptionChange.textContent = 'Same as last month';
                    consumptionChange.style.color = '#64748b';
                }
            } else {
                consumptionChange.textContent = 'This month';
                consumptionChange.style.color = '#64748b';
            }
        } else {
            console.error('Failed to load dashboard data:', result.message);
            showNotification('Failed to load dashboard data', 'error');
        }
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showNotification('Error loading dashboard data', 'error');
    }
}

// Load recent readings from backend
async function loadRecentReadings() {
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
            displayRecentReadings(result.data);
        } else {
            console.error('Failed to load recent readings:', result.message);
        }
    } catch (error) {
        console.error('Error loading recent readings:', error);
    }
}

// Display recent readings in table
function displayRecentReadings(readings) {
    const tableBody = document.getElementById('recentReadingsTable');
    
    if (readings.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 40px;">No readings recorded yet</td></tr>';
        return;
    }
    
    tableBody.innerHTML = readings.map(reading => `
        <tr>
            <td>${reading.customer_name}</td>
            <td>${reading.account_number}</td>
            <td>${parseFloat(reading.previous_reading).toFixed(2)} m³</td>
            <td>${parseFloat(reading.present_reading).toFixed(2)} m³</td>
            <td>${parseFloat(reading.consumption).toFixed(2)} m³</td>
            <td>${formatDate(reading.billing_date)}</td>
            <td><span class="badge badge-success">Completed</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editReading('${reading.account_number}')" style="padding: 6px 12px; font-size: 12px;">
                    Edit
                </button>
            </td>
        </tr>
    `).join('');
}

// Edit reading function
function editReading(accountNumber) {
    // Redirect to meter reading page with account number parameter
    window.location.href = `meter-reading.html?account=${accountNumber}`;
}

// Load customers for dropdown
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
            const select = document.getElementById('customerSelect');
            select.innerHTML = '<option value="">Select Customer</option>';
            
            result.data.forEach(customer => {
                const option = document.createElement('option');
                option.value = customer.customer_id;
                option.textContent = `${customer.name} - ${customer.account_number}`;
                option.dataset.accountNumber = customer.account_number;
                option.dataset.meterNumber = customer.meter_number || 'N/A';
                option.dataset.lastReading = customer.last_reading || '0';
                select.appendChild(option);
            });
        } else {
            console.error('Failed to load customers:', result.message);
        }
    } catch (error) {
        console.error('Error loading customers:', error);
    }
}

// Load customer info when selected
function loadCustomerInfo() {
    const select = document.getElementById('customerSelect');
    const selectedOption = select.options[select.selectedIndex];
    
    if (selectedOption.value) {
        document.getElementById('accountNumber').value = selectedOption.dataset.accountNumber || '';
        document.getElementById('meterNumber').value = selectedOption.dataset.meterNumber || '';
        document.getElementById('previousReading').value = selectedOption.dataset.lastReading || '0';
        calculateConsumption();
    } else {
        document.getElementById('accountNumber').value = '';
        document.getElementById('meterNumber').value = '';
        document.getElementById('previousReading').value = '';
        document.getElementById('presentReading').value = '';
        document.getElementById('consumption').value = '';
    }
}

// Load customers with due meter readings
async function loadDueReadings() {
    const filter = document.getElementById('filterDueReadings')?.value || 'week';
    
    try {
        const response = await fetch(`../shared/api/staff.php?action=getDueReadings&filter=${filter}`);
        const data = await response.json();
        
        if (data.success) {
            displayDueReadings(data.data.customers);
        } else {
            console.error('Failed to load due readings:', data.message);
        }
    } catch (error) {
        console.error('Error loading due readings:', error);
    }
}

// Display due readings with priority
function displayDueReadings(customers) {
    const tbody = document.getElementById('dueReadingsTableBody');
    
    if (!customers || customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 2rem; color: #6B7280;">No readings due for selected filter</td></tr>';
        return;
    }
    
    tbody.innerHTML = customers.map(customer => {
        const daysUntilDue = parseInt(customer.days_until_due);
        let priorityBadge = '';
        let rowClass = '';
        let daysText = '';
        
        if (daysUntilDue < 0) {
            priorityBadge = '<span class="badge badge-danger">🔴 OVERDUE</span>';
            rowClass = 'priority-overdue';
            daysText = `${Math.abs(daysUntilDue)} days overdue`;
        } else if (daysUntilDue === 0) {
            priorityBadge = '<span class="badge badge-warning">🟡 DUE TODAY</span>';
            rowClass = 'priority-today';
            daysText = 'Due today';
        } else if (daysUntilDue <= 3) {
            priorityBadge = '<span class="badge badge-info">🟠 DUE SOON</span>';
            rowClass = 'priority-soon';
            daysText = `${daysUntilDue} days left`;
        } else {
            priorityBadge = '<span class="badge badge-success">🟢 UPCOMING</span>';
            rowClass = 'priority-upcoming';
            daysText = `${daysUntilDue} days left`;
        }
        
        return `
            <tr class="${rowClass}">
                <td>${priorityBadge}</td>
                <td><strong>${customer.name || 'N/A'}</strong></td>
                <td>${customer.customer_id || 'N/A'}</td>
                <td>${customer.meter_number || 'N/A'}</td>
                <td>${customer.last_reading_date ? formatDate(customer.last_reading_date) : 'No previous reading'}</td>
                <td><strong>${customer.next_due_date ? formatDate(customer.next_due_date) : 'N/A'}</strong></td>
                <td>${daysText}</td>
                <td>
                    <button class="btn btn-primary btn-sm" onclick="recordReadingForCustomer('${customer.customer_id}')" style="padding: 6px 12px; font-size: 12px;">
                        📝 Record Now
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Quick record from due readings list
function recordReadingForCustomer(customerId) {
    openReadingModal();
    
    // Auto-select the customer after a brief delay to ensure modal is open
    setTimeout(() => {
        const customerSelect = document.getElementById('customerSelect');
        if (customerSelect) {
            customerSelect.value = customerId;
            loadCustomerInfo();
        }
    }, 100);
}

// Calculate consumption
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

// Open reading modal (for adding new reading)
function openReadingModal() {
    document.getElementById('readingModalTitle').textContent = 'Record Meter Reading';
    document.getElementById('editMode').value = 'false';
    document.getElementById('readingId').value = '';
    document.getElementById('readingForm').reset();
    document.getElementById('saveButton').textContent = 'Save Reading';
    document.getElementById('accountNumber').value = '';
    document.getElementById('meterNumber').value = '';
    document.getElementById('consumption').value = '';
    document.getElementById('totalAmount').textContent = '₱0.00';
    setTodayDate();
    document.getElementById('readingModal').classList.add('show');
}

// Edit reading (populate modal with existing data)
async function editReading(accountNumber) {
    try {
        // Get reading details from the table row
        const rows = document.querySelectorAll('#recentReadingsTable tr');
        let readingData = null;
        
        rows.forEach(row => {
            const cells = row.cells;
            if (cells && cells[1] && cells[1].textContent === accountNumber) {
                readingData = {
                    customer_name: cells[0].textContent,
                    account_number: cells[1].textContent,
                    previous_reading: parseFloat(cells[2].textContent),
                    present_reading: parseFloat(cells[3].textContent),
                    consumption: parseFloat(cells[4].textContent),
                    billing_date: cells[5].textContent
                };
            }
        });
        
        if (!readingData) return;
        
        // Populate modal
        document.getElementById('readingModalTitle').textContent = 'Edit Meter Reading';
        document.getElementById('editMode').value = 'true';
        document.getElementById('saveButton').textContent = 'Update Reading';
        
        // Set customer select
        const select = document.getElementById('customerSelect');
        for (let option of select.options) {
            if (option.dataset.accountNumber === accountNumber) {
                select.value = option.value;
                loadCustomerInfo();
                break;
            }
        }
        
        // Set reading values
        document.getElementById('previousReading').value = readingData.previous_reading;
        document.getElementById('presentReading').value = readingData.present_reading;
        document.getElementById('consumption').value = readingData.consumption;
        
        // Parse and set date
        const dateStr = readingData.billing_date;
        const date = new Date(dateStr);
        const formattedDate = date.toISOString().split('T')[0];
        document.getElementById('billingDate').value = formattedDate;
        
        // Recalculate total amount based on populated values
        if (typeof calculateConsumption === 'function') {
            calculateConsumption();
        }

        // Show modal
        document.getElementById('readingModal').classList.add('show');
        
    } catch (error) {
        console.error('Error loading reading for edit:', error);
        showNotification('Error loading reading data', 'error');
    }
}

// Close reading modal
function closeReadingModal() {
    document.getElementById('readingModal').classList.remove('show');
    document.getElementById('readingForm').reset();
}

// Save reading (add or update)
async function saveReading(event) {
    event.preventDefault();
    
    const formData = {
        customer_id: document.getElementById('customerSelect').value,
        account_number: document.getElementById('accountNumber').value,
        previous_reading: document.getElementById('previousReading').value,
        present_reading: document.getElementById('presentReading').value,
        consumption: document.getElementById('consumption').value,
        billing_date: document.getElementById('billingDate').value,
        reading_id: document.getElementById('readingId').value,
        edit_mode: document.getElementById('editMode').value === 'true'
    };
    
    // Validate consumption
    if (parseFloat(formData.consumption) < 0) {
        showNotification('Present reading must be greater than previous reading', 'error');
        return;
    }
    
    try {
        const response = await fetch('../shared/api/staff.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'recordMeterReading',
                ...formData
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification(formData.edit_mode ? 'Reading updated successfully' : 'Reading recorded successfully', 'success');
            closeReadingModal();
            loadRecentReadings();
            loadDashboardData();
        } else {
            showNotification(result.message || 'Failed to save reading', 'error');
        }
    } catch (error) {
        console.error('Error saving reading:', error);
        showNotification('Error saving reading', 'error');
    }
}

// Close logout modal
function closeLogoutModal() {
    document.getElementById('logoutModal').classList.remove('show');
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

// Logout function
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
    sessionStorage.removeItem('staff');
    sessionStorage.removeItem('staffSession');
    localStorage.removeItem('user');
    window.location.href = '../index.html';
}
