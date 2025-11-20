// Staff Reports Page JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initMobileMenu();
});

// Generate report
async function generateReport(type) {
    const reportTitle = document.getElementById('reportTitle');
    const reportContent = document.getElementById('reportContent');
    const printButton = document.getElementById('printButton');
    
    // Show loading
    reportContent.innerHTML = `
        <div style="text-align: center; padding: 64px 20px; color: #6B7280;">
            <div style="font-size: 48px; margin-bottom: 16px;">⏳</div>
            <p style="font-size: 18px; font-weight: 600;">Generating report...</p>
        </div>
    `;
    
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
            const readings = filterReadingsByType(result.data, type);
            displayReport(type, readings);
            printButton.style.display = 'block';
        } else {
            showError('Failed to generate report');
        }
    } catch (error) {
        console.error('Error generating report:', error);
        showError('Error generating report');
    }
}

// Filter readings by report type
function filterReadingsByType(readings, type) {
    const now = new Date();
    
    switch(type) {
        case 'daily':
            const today = now.toISOString().split('T')[0];
            return readings.filter(r => {
                const readingDate = new Date(r.billing_date).toISOString().split('T')[0];
                return readingDate === today;
            });
            
        case 'weekly':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return readings.filter(r => {
                const readingDate = new Date(r.billing_date);
                return readingDate >= weekAgo && readingDate <= now;
            });
            
        case 'monthly':
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();
            return readings.filter(r => {
                const readingDate = new Date(r.billing_date);
                return readingDate.getMonth() === currentMonth && readingDate.getFullYear() === currentYear;
            });
            
        default:
            return readings;
    }
}

// Display report
function displayReport(type, readings) {
    const reportTitle = document.getElementById('reportTitle');
    const reportContent = document.getElementById('reportContent');
    
    const titles = {
        'daily': '📅 DAILY REPORT',
        'weekly': '📊 WEEKLY REPORT',
        'monthly': '📈 MONTHLY REPORT'
    };
    
    const periods = {
        'daily': new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        'weekly': `Week of ${new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toLocaleDateString()} - ${new Date().toLocaleDateString()}`,
        'monthly': new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    };
    
    reportTitle.textContent = titles[type];
    
    if (readings.length === 0) {
        reportContent.innerHTML = `
            <div style="text-align: center; padding: 64px 20px; color: #6B7280;">
                <div style="font-size: 64px; margin-bottom: 16px;">📭</div>
                <p style="font-size: 18px; font-weight: 600;">No readings found for this period</p>
            </div>
        `;
        return;
    }
    
    // Calculate statistics
    const totalReadings = readings.length;
    const totalConsumption = readings.reduce((sum, r) => sum + parseFloat(r.consumption), 0);
    const totalAmount = readings.reduce((sum, r) => {
        const consumption = parseFloat(r.consumption);
        const amount = consumption > 8 ? 175 + ((consumption - 8) * 25) : 175;
        return sum + amount;
    }, 0);
    const avgConsumption = totalConsumption / totalReadings;
    
    reportContent.innerHTML = `
        <div class="report-container">
            <div style="text-align: center; margin-bottom: 32px; padding-bottom: 24px; border-bottom: 2px solid #BCCCDC;">
                <h2 style="font-size: 24px; font-weight: 800; color: #1e293b; margin-bottom: 8px;">${titles[type].replace(/📅|📊|📈/, '').trim()}</h2>
                <p style="color: #6B7280; font-weight: 600;">${periods[type]}</p>
            </div>
            
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px;">
                <div style="background: #F8FAFC; padding: 20px; border-radius: 12px; border: 2px solid #D9EAFD; text-align: center;">
                    <div style="font-size: 14px; color: #6B7280; margin-bottom: 8px; font-weight: 600;">Total Readings</div>
                    <div style="font-size: 32px; font-weight: 800; color: #1e40af;">${totalReadings}</div>
                </div>
                <div style="background: #F8FAFC; padding: 20px; border-radius: 12px; border: 2px solid #D9EAFD; text-align: center;">
                    <div style="font-size: 14px; color: #6B7280; margin-bottom: 8px; font-weight: 600;">Total Consumption</div>
                    <div style="font-size: 32px; font-weight: 800; color: #1e40af;">${totalConsumption.toFixed(2)} m³</div>
                </div>
                <div style="background: #F8FAFC; padding: 20px; border-radius: 12px; border: 2px solid #D9EAFD; text-align: center;">
                    <div style="font-size: 14px; color: #6B7280; margin-bottom: 8px; font-weight: 600;">Average</div>
                    <div style="font-size: 32px; font-weight: 800; color: #1e40af;">${avgConsumption.toFixed(2)} m³</div>
                </div>
                <div style="background: #F8FAFC; padding: 20px; border-radius: 12px; border: 2px solid #059669; text-align: center;">
                    <div style="font-size: 14px; color: #6B7280; margin-bottom: 8px; font-weight: 600;">Total Amount</div>
                    <div style="font-size: 32px; font-weight: 800; color: #059669;">₱${totalAmount.toFixed(2)}</div>
                </div>
            </div>
            
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #F8FAFC; border-bottom: 2px solid #BCCCDC;">
                        <th style="padding: 12px; text-align: left; font-weight: 700; color: #1e293b;">DATE</th>
                        <th style="padding: 12px; text-align: left; font-weight: 700; color: #1e293b;">CUSTOMER</th>
                        <th style="padding: 12px; text-align: left; font-weight: 700; color: #1e293b;">ACCOUNT NO.</th>
                        <th style="padding: 12px; text-align: right; font-weight: 700; color: #1e293b;">PREVIOUS</th>
                        <th style="padding: 12px; text-align: right; font-weight: 700; color: #1e293b;">PRESENT</th>
                        <th style="padding: 12px; text-align: right; font-weight: 700; color: #1e293b;">CONSUMPTION</th>
                        <th style="padding: 12px; text-align: right; font-weight: 700; color: #1e293b;">AMOUNT</th>
                    </tr>
                </thead>
                <tbody>
                    ${readings.map(reading => {
                        const consumption = parseFloat(reading.consumption);
                        const amount = consumption > 8 ? 175 + ((consumption - 8) * 25) : 175;
                        return `
                            <tr style="border-bottom: 1px solid #e2e8f0;">
                                <td style="padding: 12px;">${formatDate(reading.billing_date)}</td>
                                <td style="padding: 12px; font-weight: 600;">${reading.customer_name}</td>
                                <td style="padding: 12px;">${reading.account_number}</td>
                                <td style="padding: 12px; text-align: right;">${parseFloat(reading.previous_reading).toFixed(2)} m³</td>
                                <td style="padding: 12px; text-align: right;">${parseFloat(reading.present_reading).toFixed(2)} m³</td>
                                <td style="padding: 12px; text-align: right; font-weight: 700; color: #1e40af;">${parseFloat(reading.consumption).toFixed(2)} m³</td>
                                <td style="padding: 12px; text-align: right; font-weight: 700; color: #059669;">₱${amount.toFixed(2)}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
                <tfoot>
                    <tr style="background: #F8FAFC; border-top: 2px solid #BCCCDC;">
                        <td colspan="5" style="padding: 16px; text-align: right; font-weight: 700; font-size: 16px;">TOTAL:</td>
                        <td style="padding: 16px; text-align: right; font-weight: 800; font-size: 16px; color: #1e40af;">${totalConsumption.toFixed(2)} m³</td>
                        <td style="padding: 16px; text-align: right; font-weight: 800; font-size: 16px; color: #059669;">₱${totalAmount.toFixed(2)}</td>
                    </tr>
                </tfoot>
            </table>
        </div>
    `;
}

// Print report
function printReport() {
    window.print();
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

// Show error
function showError(message) {
    const reportContent = document.getElementById('reportContent');
    reportContent.innerHTML = `
        <div style="text-align: center; padding: 64px 20px; color: #ef4444;">
            <div style="font-size: 64px; margin-bottom: 16px;">❌</div>
            <p style="font-size: 18px; font-weight: 600;">${message}</p>
        </div>
    `;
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
