// Dashboard JavaScript
let revenueChart, consumptionChart;

// Load dashboard data
async function loadDashboardData() {
    try {
        const response = await fetch('../shared/api/transactions.php?stats=dashboard');
        
        if (!response.ok) {
            console.error('HTTP Error:', response.status);
            loadDefaultData();
            return;
        }
        
        const result = await response.json();
        
        if (result.success && result.data) {
            updateStats(result.data.stats);
            renderRevenueChart(result.data.monthly_revenue || []);
            renderConsumptionChart(result.data.monthly_consumption || []);
            renderRecentTransactions(result.data.recent_transactions || []);
        } else {
            console.error('API Error:', result.message);
            loadDefaultData();
        }
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
        loadDefaultData();
    }
}

// Load default data
function loadDefaultData() {
    console.log('Loading default data as fallback');
    updateStats({
        total_revenue: 0,
        total_revenue_last_month: 0,
        active_customers: 0,
        active_customers_last_month: 0,
        pending_bills: 0,
        pending_bills_last_month: 0,
        water_usage: 0,
        water_usage_last_month: 0
    });
    renderRevenueChart([]);
    renderConsumptionChart([]);
    renderRecentTransactions([]);
}

// Update stats cards
function updateStats(stats) {
    // Update Total Revenue
    document.getElementById('totalRevenue').textContent = formatCurrency(stats.total_revenue || 0);
    const revenueChange = document.querySelector('.card:nth-child(1) .card-change');
    if (stats.total_revenue_last_month > 0) {
        const change = ((stats.total_revenue - stats.total_revenue_last_month) / stats.total_revenue_last_month) * 100;
        if (change > 0) {
            revenueChange.textContent = `+${change.toFixed(1)}%`;
            revenueChange.style.color = '#10b981';
        } else if (change < 0) {
            revenueChange.textContent = `${change.toFixed(1)}%`;
            revenueChange.style.color = '#ef4444';
        } else {
            revenueChange.textContent = 'No change';
            revenueChange.style.color = '#64748b';
        }
    } else {
        revenueChange.textContent = 'First month';
        revenueChange.style.color = '#64748b';
    }
    
    // Update Active Customers
    document.getElementById('activeCustomers').textContent = stats.active_customers || 0;
    const customersChange = document.querySelector('.card:nth-child(2) .card-change');
    if (stats.active_customers_last_month > 0) {
        const newCustomers = stats.active_customers - stats.active_customers_last_month;
        if (newCustomers > 0) {
            customersChange.textContent = `+${newCustomers} new`;
            customersChange.style.color = '#10b981';
        } else if (newCustomers < 0) {
            customersChange.textContent = `${newCustomers}`;
            customersChange.style.color = '#ef4444';
        } else {
            customersChange.textContent = 'No change';
            customersChange.style.color = '#64748b';
        }
    } else {
        customersChange.textContent = 'Active';
        customersChange.style.color = '#64748b';
    }
    
    // Update Pending Bills
    document.getElementById('pendingBills').textContent = stats.pending_bills || 0;
    const billsChange = document.querySelector('.card:nth-child(3) .card-change');
    if (stats.pending_bills_last_month > 0) {
        const change = ((stats.pending_bills - stats.pending_bills_last_month) / stats.pending_bills_last_month) * 100;
        if (change > 0) {
            billsChange.textContent = `+${change.toFixed(1)}%`;
            billsChange.style.color = '#ef4444';
        } else if (change < 0) {
            billsChange.textContent = `${change.toFixed(1)}%`;
            billsChange.style.color = '#10b981';
        } else {
            billsChange.textContent = 'No change';
            billsChange.style.color = '#64748b';
        }
    } else if (stats.pending_bills === 0) {
        billsChange.textContent = 'All paid';
        billsChange.style.color = '#10b981';
    } else {
        billsChange.textContent = 'Pending';
        billsChange.style.color = '#f59e0b';
    }
    
    // Update Water Usage
    document.getElementById('waterUsage').textContent = parseFloat(stats.water_usage || 0).toLocaleString();
    const usageChange = document.querySelector('.card:nth-child(4) .card-change');
    if (stats.water_usage_last_month > 0) {
        const change = ((stats.water_usage - stats.water_usage_last_month) / stats.water_usage_last_month) * 100;
        if (change < 0) {
            usageChange.textContent = `${change.toFixed(1)}%`;
            usageChange.style.color = '#10b981';
            usageChange.classList.add('negative');
        } else if (change > 0) {
            usageChange.textContent = `+${change.toFixed(1)}%`;
            usageChange.style.color = '#ef4444';
            usageChange.classList.remove('negative');
        } else {
            usageChange.textContent = 'No change';
            usageChange.style.color = '#64748b';
            usageChange.classList.remove('negative');
        }
    } else {
        usageChange.textContent = 'This month';
        usageChange.style.color = '#64748b';
    }
}

// Render revenue chart
function renderRevenueChart(data) {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;
    
    const chartContext = ctx.getContext('2d');
    
    if (revenueChart) {
        revenueChart.destroy();
    }
    
    // Use only real data from database
    const months = data.length > 0 ? data.map(d => d.month) : [];
    const collections = data.length > 0 ? data.map(d => parseFloat(d.collections || 0)) : [];
    const pending = data.length > 0 ? data.map(d => parseFloat(d.pending || 0)) : [];
    
    // Show message if no data
    if (months.length === 0) {
        const container = ctx.parentElement;
        const existingMsg = container.querySelector('.no-data-message');
        if (!existingMsg) {
            const message = document.createElement('div');
            message.className = 'no-data-message';
            message.style.cssText = 'position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; color: #64748b; font-size: 14px;';
            message.innerHTML = '<p>No revenue data available</p><p style="font-size: 12px; margin-top: 5px;">Data will appear once transactions are recorded</p>';
            container.style.position = 'relative';
            container.appendChild(message);
        }
        ctx.style.display = 'none';
        return;
    } else {
        const container = ctx.parentElement;
        const existingMsg = container.querySelector('.no-data-message');
        if (existingMsg) existingMsg.remove();
        ctx.style.display = 'block';
    }
    
    revenueChart = new Chart(chartContext, {
        type: 'bar',
        data: {
            labels: months,
            datasets: [
                {
                    label: 'Collections',
                    data: collections,
                    backgroundColor: '#D9EAFD',
                    borderColor: '#3b82f6',
                    borderWidth: 1
                },
                {
                    label: 'Pending',
                    data: pending,
                    backgroundColor: '#9AA6B2',
                    borderColor: '#64748b',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₱' + value.toLocaleString();
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom'
                }
            }
        }
    });
}

// Render consumption chart
function renderConsumptionChart(data) {
    const ctx = document.getElementById('consumptionChart');
    if (!ctx) return;
    
    const chartContext = ctx.getContext('2d');
    
    if (consumptionChart) {
        consumptionChart.destroy();
    }
    
    // Use only real data from database
    const months = data && data.length > 0 ? data.map(d => d.month) : [];
    const consumption = data && data.length > 0 ? data.map(d => parseFloat(d.total_consumption || 0)) : [];
    
    // Show message if no data
    if (months.length === 0) {
        const container = ctx.parentElement;
        const existingMsg = container.querySelector('.no-data-message');
        if (!existingMsg) {
            const message = document.createElement('div');
            message.className = 'no-data-message';
            message.style.cssText = 'position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; color: #64748b; font-size: 14px;';
            message.innerHTML = '<p>No consumption data available</p><p style="font-size: 12px; margin-top: 5px;">Data will appear once billing records are created</p>';
            container.style.position = 'relative';
            container.appendChild(message);
        }
        ctx.style.display = 'none';
        return;
    } else {
        const container = ctx.parentElement;
        const existingMsg = container.querySelector('.no-data-message');
        if (existingMsg) existingMsg.remove();
        ctx.style.display = 'block';
    }
    
    consumptionChart = new Chart(chartContext, {
        type: 'line',
        data: {
            labels: months,
            datasets: [{
                label: 'Overall Consumption',
                data: consumption,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.4,
                fill: true,
                borderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value.toLocaleString() + ' m³';
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Consumption: ' + context.parsed.y.toLocaleString() + ' m³';
                        }
                    }
                }
            }
        }
    });
}

// Render recent transactions
function renderRecentTransactions(transactions) {
    const tbody = document.getElementById('transactionsTableBody');
    
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (!transactions || transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #64748b; padding: 2rem;">No recent transactions found</td></tr>';
        return;
    }
    
    transactions.forEach(txn => {
        const tr = document.createElement('tr');
        
        // Determine status based on transaction type
        let statusClass = 'success';
        let statusText = 'COMPLETED';
        
        if (txn.type === 'Payment') {
            statusClass = 'success';
            statusText = 'COMPLETED';
        } else if (txn.type === 'Refund') {
            statusClass = 'warning';
            statusText = 'REFUNDED';
        } else if (txn.type === 'Billing') {
            statusClass = 'info';
            statusText = 'PENDING';
        }
        
        tr.innerHTML = `
            <td style="color: #3b82f6; font-weight: 500;">${txn.transaction_id || 'N/A'}</td>
            <td>${txn.customer_name || 'Unknown Customer'}</td>
            <td>${txn.type || 'N/A'}</td>
            <td style="font-weight: 600;">${formatCurrency(parseFloat(txn.amount || 0))}</td>
            <td>${formatDateTime(txn.date_time)}</td>
            <td><span class="badge badge-${statusClass}">${statusText}</span></td>
            <td style="color: #9AA6B2; cursor: pointer;">›</td>
        `;
        tbody.appendChild(tr);
    });
}

function formatDateTime(dateTimeString) {
    if (!dateTimeString) return 'N/A';
    try {
        const date = new Date(dateTimeString);
        return date.toLocaleDateString('en-US', {
            month: '2-digit',
            day: '2-digit',
            year: 'numeric'
        });
    } catch (e) {
        return 'Invalid Date';
    }
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('Dashboard loaded, Chart.js available:', typeof Chart !== 'undefined');
    
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.error('Chart.js is not loaded!');
        return;
    }
    
    // Load dashboard data from API
    console.log('Fetching dashboard data from API...');
    loadDashboardData();
    
    // Mobile menu toggle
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
