// Staff Analytics Page JavaScript

let consumptionChartInstance = null;
let completionChartInstance = null;

document.addEventListener('DOMContentLoaded', function() {
    loadAnalytics();
    initMobileMenu();
});

// Load analytics data
async function loadAnalytics() {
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
            processAnalyticsData(result.data);
        }
    } catch (error) {
        console.error('Error loading analytics:', error);
    }
}

// Process and display analytics data
function processAnalyticsData(readings) {
    // Group readings by month
    const monthlyData = {};
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    readings.forEach(reading => {
        const date = new Date(reading.billing_date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = {
                consumption: 0,
                count: 0,
                revenue: 0
            };
        }
        
        monthlyData[monthKey].consumption += parseFloat(reading.consumption);
        monthlyData[monthKey].count += 1;
        const consumption = parseFloat(reading.consumption);
        const amount = consumption > 8 ? 175 + ((consumption - 8) * 25) : 175;
        monthlyData[monthKey].revenue += amount;
    });
    
    // Get last 6 months
    const months = [];
    const consumptionData = [];
    
    for (let i = 5; i >= 0; i--) {
        const date = new Date(currentYear, currentMonth - i, 1);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const monthName = date.toLocaleDateString('en-US', { month: 'short' });
        
        months.push(monthName);
        consumptionData.push(monthlyData[monthKey]?.consumption || 0);
    }
    
    // Create charts
    createConsumptionChart(months, consumptionData);
    createCompletionChart();
    
    // Display top consumers
    displayTopConsumers(readings);
    
    // Update statistics
    updateStatistics(readings);
}

// Create consumption trend chart
function createConsumptionChart(labels, data) {
    const ctx = document.getElementById('consumptionChart');
    
    if (consumptionChartInstance) {
        consumptionChartInstance.destroy();
    }
    
    consumptionChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total Consumption (m³)',
                data: data,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 12,
                    titleFont: { size: 14, weight: 'bold' },
                    bodyFont: { size: 13 },
                    callbacks: {
                        label: function(context) {
                            return `${context.parsed.y.toFixed(2)} m³`;
                        }
                    }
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

// Create completion rate chart
function createCompletionChart() {
    const ctx = document.getElementById('completionChart');
    
    if (completionChartInstance) {
        completionChartInstance.destroy();
    }
    
    // Sample data - you can make this dynamic based on actual data
    const completed = 85;
    const pending = 15;
    
    completionChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'Pending'],
            datasets: [{
                data: [completed, pending],
                backgroundColor: [
                    '#10b981',
                    '#f59e0b'
                ],
                borderWidth: 0,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.label}: ${context.parsed}%`;
                        }
                    }
                }
            }
        }
    });
}

// Display top consumers
function displayTopConsumers(readings) {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    // Filter current month readings
    const monthlyReadings = readings.filter(r => {
        const date = new Date(r.billing_date);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });
    
    // Sort by consumption
    monthlyReadings.sort((a, b) => parseFloat(b.consumption) - parseFloat(a.consumption));
    
    // Take top 10
    const topConsumers = monthlyReadings.slice(0, 10);
    
    const tbody = document.getElementById('topConsumersTable');
    
    if (topConsumers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem; color: #6B7280;">No data available for this month</td></tr>';
        return;
    }
    
    tbody.innerHTML = topConsumers.map((reading, index) => {
        const consumption = parseFloat(reading.consumption);
        const amount = consumption > 8 ? 175 + ((consumption - 8) * 25) : 175;
        const rank = index + 1;
        
        let medal = '';
        if (rank === 1) medal = '🥇';
        else if (rank === 2) medal = '🥈';
        else if (rank === 3) medal = '🥉';
        else medal = `#${rank}`;
        
        let trend = consumption > 30 ? '📈 High' : consumption > 20 ? '➡️ Average' : '📉 Low';
        let trendColor = consumption > 30 ? '#ef4444' : consumption > 20 ? '#f59e0b' : '#10b981';
        
        return `
            <tr>
                <td style="font-size: 20px; font-weight: 700;">${medal}</td>
                <td><strong>${reading.customer_name}</strong></td>
                <td>${reading.account_number}</td>
                <td>MTR-${reading.account_number.substring(2)}</td>
                <td style="font-weight: 700; color: #1e40af;">${consumption.toFixed(2)} m³</td>
                <td style="font-weight: 700; color: #059669;">₱${amount.toFixed(2)}</td>
                <td style="color: ${trendColor}; font-weight: 600;">${trend}</td>
            </tr>
        `;
    }).join('');
}

// Update statistics
function updateStatistics(readings) {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyReadings = readings.filter(r => {
        const date = new Date(r.billing_date);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });
    
    if (monthlyReadings.length === 0) {
        return;
    }
    
    const consumptions = monthlyReadings.map(r => parseFloat(r.consumption));
    const highest = Math.max(...consumptions);
    const lowest = Math.min(...consumptions);
    const average = consumptions.reduce((a, b) => a + b, 0) / consumptions.length;
    const totalRevenue = monthlyReadings.reduce((sum, r) => {
        const consumption = parseFloat(r.consumption);
        const amount = consumption > 8 ? 175 + ((consumption - 8) * 25) : 175;
        return sum + amount;
    }, 0);
    
    document.getElementById('statHighest').textContent = `${highest.toFixed(2)} m³`;
    document.getElementById('statLowest').textContent = `${lowest.toFixed(2)} m³`;
    document.getElementById('statAverage').textContent = `${average.toFixed(2)} m³`;
    document.getElementById('statRevenue').textContent = `₱${totalRevenue.toFixed(2)}`;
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
