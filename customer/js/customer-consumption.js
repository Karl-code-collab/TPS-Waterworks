// Check customer authentication
checkCustomerAuth();

let usageChart = null;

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
    loadConsumptionData(customer.customer_id);
}

async function loadConsumptionData(customerId) {
    try {
        const response = await fetch(`../shared/api/customers.php?action=consumption&customer_id=${customerId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            updateSummary(data.data.summary);
            displayUsageTable(data.data.usage_history);
            createUsageChart(data.data.chart_data);
        } else {
            console.error('Failed to load consumption data:', data.message);
            showError('Failed to load consumption data');
        }
    } catch (error) {
        console.error('Error loading consumption data:', error);
        showError('Error connecting to server');
    }
}

function showError(message) {
    const table = document.getElementById('usageTable');
    if (table) {
        table.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px; color: #ef4444;">
                    ${message}
                </td>
            </tr>
        `;
    }
}

function updateSummary(summary) {
    document.getElementById('currentMonthUsage').textContent = `${summary.current_month || 0} m³`;
    document.getElementById('avgUsage').textContent = `${summary.average || 0} m³`;
    document.getElementById('maxUsage').textContent = `${summary.max || 0} m³`;
    document.getElementById('minUsage').textContent = `${summary.min || 0} m³`;
    
    // Update trends
    const currentTrend = document.getElementById('currentTrend');
    if (summary.month_change) {
        const change = summary.month_change;
        currentTrend.textContent = `${change > 0 ? '+' : ''}${change}% vs last month`;
        currentTrend.style.color = change > 0 ? '#ef4444' : '#22c55e';
    }
    
    document.getElementById('maxMonth').textContent = summary.max_month || 'N/A';
    document.getElementById('minMonth').textContent = summary.min_month || 'N/A';
}

function displayUsageTable(usageHistory) {
    const table = document.getElementById('usageTable');
    
    if (usageHistory.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px; color: #64748b;">
                    No usage history found
                </td>
            </tr>
        `;
        return;
    }
    
    table.innerHTML = usageHistory.map(record => `
        <tr>
            <td>${record.period}</td>
            <td>${record.previous_reading} m³</td>
            <td>${record.current_reading} m³</td>
            <td><strong>${record.consumption} m³</strong></td>
            <td>${formatCurrency(record.amount_billed)}</td>
            <td>${formatDate(record.reading_date)}</td>
        </tr>
    `).join('');
}

function createUsageChart(chartData) {
    const ctx = document.getElementById('usageChart').getContext('2d');
    
    if (usageChart) {
        usageChart.destroy();
    }
    
    usageChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [{
                label: 'Water Consumption (m³)',
                data: chartData.values,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value + ' m³';
                        }
                    }
                }
            }
        }
    });
}

// Period selector
document.getElementById('chartPeriod').addEventListener('change', function() {
    const session = sessionStorage.getItem('customerSession');
    if (session) {
        const customer = JSON.parse(session);
        loadConsumptionData(customer.customer_id, this.value);
    }
});

function formatCurrency(amount) {
    return '₱' + parseFloat(amount).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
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
