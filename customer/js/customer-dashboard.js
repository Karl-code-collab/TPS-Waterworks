// Check customer authentication
checkCustomerAuth();

// Chart instance
let usageChart = null;

function checkCustomerAuth() {
    const session = sessionStorage.getItem('customerSession');
    if (!session) {
        window.location.href = '../index.html';
        return;
    }
    
    const customer = JSON.parse(session);
    document.getElementById('customerName').textContent = customer.name;
    document.getElementById('headerCustomerName').textContent = customer.name;
    
    loadDashboardData(customer.customer_id);
}

async function loadDashboardData(customerId) {
    try {
        // Load account overview
        const response = await fetch(`../shared/api/customers.php?action=overview&customer_id=${customerId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            updateDashboard(data.data);
        } else {
            console.error('Failed to load dashboard:', data.message);
            showNotification('Failed to load dashboard data', 'error');
            // Show empty state instead of sample data
            showEmptyState();
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showNotification('Error connecting to server', 'error');
        showEmptyState();
    }
}

function showNotification(message, type = 'info') {
    // Simple notification function
    console.log(`${type.toUpperCase()}: ${message}`);
    // You can enhance this with a proper notification UI
}

function showEmptyState() {
    document.getElementById('currentBalance').textContent = '₱0.00';
    document.getElementById('pendingBills').textContent = '₱0.00';
    document.getElementById('currentUsage').textContent = '0.00';
    
    const table = document.getElementById('recentBillsTable');
    if (table) {
        table.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px; color: #64748b;">
                    No billing data available
                </td>
            </tr>
        `;
    }
}

function updateDashboard(data) {
    // Update stats
    document.getElementById('currentBalance').textContent = formatCurrency(data.balance || 0);
    document.getElementById('pendingBills').textContent = formatCurrency(data.pending_bills || 0);
    document.getElementById('currentUsage').textContent = (data.current_usage || 0).toFixed(2);
    
    // Calculate and update balance change percentage
    const balanceChangeEl = document.getElementById('balanceStatus');
    if (data.previous_balance !== undefined && data.previous_balance > 0) {
        const balanceChange = ((data.balance - data.previous_balance) / data.previous_balance) * 100;
        if (balanceChange < 0) {
            balanceChangeEl.textContent = `${balanceChange.toFixed(1)}%`;
            balanceChangeEl.style.color = '#10b981'; // Green for reduction
        } else if (balanceChange > 0) {
            balanceChangeEl.textContent = `+${balanceChange.toFixed(1)}%`;
            balanceChangeEl.style.color = '#ef4444'; // Red for increase
        } else {
            balanceChangeEl.textContent = 'No change';
            balanceChangeEl.style.color = '#64748b';
        }
    } else if (data.balance === 0) {
        balanceChangeEl.textContent = 'Paid in full';
        balanceChangeEl.style.color = '#10b981';
    } else {
        balanceChangeEl.textContent = 'No previous data';
        balanceChangeEl.style.color = '#64748b';
    }
    
    // Calculate and update bill change percentage
    const billChangeEl = document.querySelector('.card:nth-child(2) .card-change');
    if (data.previous_month_bill !== undefined && data.previous_month_bill > 0) {
        const billChange = ((data.pending_bills - data.previous_month_bill) / data.previous_month_bill) * 100;
        if (billChange > 0) {
            billChangeEl.textContent = `+${billChange.toFixed(1)}%`;
            billChangeEl.style.color = '#ef4444';
        } else if (billChange < 0) {
            billChangeEl.textContent = `${billChange.toFixed(1)}%`;
            billChangeEl.style.color = '#10b981';
        } else {
            billChangeEl.textContent = 'Same as last month';
            billChangeEl.style.color = '#64748b';
        }
    } else if (data.pending_bills === 0) {
        billChangeEl.textContent = 'No pending bills';
        billChangeEl.style.color = '#10b981';
    } else {
        billChangeEl.textContent = 'First bill';
        billChangeEl.style.color = '#64748b';
    }
    
    // Calculate and update usage change percentage
    const usageChangeEl = document.querySelector('.card:nth-child(3) .card-change');
    if (data.previous_usage !== undefined && data.previous_usage > 0) {
        const usageChange = ((data.current_usage - data.previous_usage) / data.previous_usage) * 100;
        if (usageChange < 0) {
            usageChangeEl.textContent = `${usageChange.toFixed(1)}%`;
            usageChangeEl.style.color = '#10b981'; // Green for reduction
        } else if (usageChange > 0) {
            usageChangeEl.textContent = `+${usageChange.toFixed(1)}%`;
            usageChangeEl.style.color = '#ef4444'; // Red for increase
        } else {
            usageChangeEl.textContent = 'No change';
            usageChangeEl.style.color = '#64748b';
        }
    } else {
        usageChangeEl.textContent = 'No previous data';
        usageChangeEl.style.color = '#64748b';
    }
    
    // Update account status
    const statusChangeEl = document.querySelector('.card:nth-child(4) .card-change');
    const statusValueEl = document.querySelector('.card:nth-child(4) .card-value');
    
    if (data.account_status) {
        statusValueEl.textContent = data.account_status;
        
        // Set status message based on account status and balance
        if (data.account_status === 'Active') {
            if (data.balance === 0) {
                statusChangeEl.textContent = 'Excellent standing';
                statusChangeEl.style.color = '#10b981';
                statusValueEl.style.color = '#10b981';
            } else if (data.balance > 0 && data.balance <= 1000) {
                statusChangeEl.textContent = 'Good standing';
                statusChangeEl.style.color = '#10b981';
                statusValueEl.style.color = '#10b981';
            } else {
                statusChangeEl.textContent = 'Payment pending';
                statusChangeEl.style.color = '#f59e0b';
                statusValueEl.style.color = '#f59e0b';
            }
        } else if (data.account_status === 'Overdue') {
            statusChangeEl.textContent = 'Payment overdue';
            statusChangeEl.style.color = '#ef4444';
            statusValueEl.style.color = '#ef4444';
        } else if (data.account_status === 'Suspended') {
            statusChangeEl.textContent = 'Contact admin';
            statusChangeEl.style.color = '#ef4444';
            statusValueEl.style.color = '#ef4444';
        } else {
            statusChangeEl.textContent = '';
        }
    }
    
    // Update account overview
    if (data.account_status) {
        document.getElementById('accountStatus').textContent = data.account_status;
    }
    if (data.customer_since) {
        document.getElementById('customerSince').textContent = data.customer_since;
    }
    if (data.service_address) {
        document.getElementById('serviceAddress').textContent = data.service_address;
    }
    if (data.contact_number) {
        document.getElementById('contactNumber').textContent = data.contact_number;
    }
    
    // Load water usage chart
    if (data.usage_data) {
        loadUsageChart(data.usage_data);
    }
    
    // Load recent bills
    if (data.recent_bills) {
        loadRecentBills(data.recent_bills);
    }
}

function loadUsageChart(usageData) {
    const ctx = document.getElementById('usageChart');
    if (!ctx) return;
    
    // Destroy existing chart if any
    if (usageChart) {
        usageChart.destroy();
    }
    
    const labels = usageData.map(d => d.month);
    const averageData = usageData.map(d => d.average);
    const yourUsageData = usageData.map(d => d.usage);
    
    usageChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Average',
                    data: averageData,
                    borderColor: '#9AA6B2',
                    backgroundColor: 'rgba(154, 166, 178, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 3,
                    pointHoverRadius: 5
                },
                {
                    label: 'Your Usage',
                    data: yourUsageData,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 3,
                    pointHoverRadius: 5
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 2,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        font: {
                            family: 'Inter',
                            size: 12
                        },
                        padding: 15,
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 12,
                    titleFont: {
                        family: 'Poppins',
                        size: 13
                    },
                    bodyFont: {
                        family: 'Inter',
                        size: 12
                    },
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            label += context.parsed.y.toFixed(2) + ' m³';
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: '#F1F5F9',
                        drawBorder: false
                    },
                    ticks: {
                        font: {
                            family: 'Inter',
                            size: 11
                        },
                        color: '#64748b',
                        callback: function(value) {
                            return value + ' m³';
                        }
                    }
                },
                x: {
                    grid: {
                        display: false,
                        drawBorder: false
                    },
                    ticks: {
                        font: {
                            family: 'Inter',
                            size: 11
                        },
                        color: '#64748b'
                    }
                }
            }
        }
    });
}

function loadRecentBills(bills) {
    const table = document.getElementById('recentBillsTable');
    
    if (bills.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px; color: #64748b;">
                    No bills found
                </td>
            </tr>
        `;
        return;
    }
    
    table.innerHTML = bills.map(bill => `
        <tr>
            <td>${bill.bill_id}</td>
            <td>${bill.period}</td>
            <td>${bill.consumption} m³</td>
            <td>${formatCurrency(bill.amount)}</td>
            <td>${formatDate(bill.due_date)}</td>
            <td><span class="badge badge-${bill.status.toLowerCase()}">${bill.status}</span></td>
            <td><button class="btn btn-sm btn-primary" onclick="viewBill('${bill.bill_id}')">View</button></td>
        </tr>
    `).join('');
}

function viewBill(billId) {
    window.location.href = `bills.html?bill=${billId}`;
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

function formatCurrency(amount) {
    return '₱' + parseFloat(amount).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric'
    });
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
