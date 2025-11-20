// Reports JavaScript
let reportsData = [];
let currentFilter = 'all';

// Load reports
async function loadReports() {
    try {
        const response = await fetch('../shared/api/reports.php', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin'
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch reports');
        }
        
        const result = await response.json();
        
        if (result.success && result.data) {
            reportsData = result.data;
            renderReports(reportsData);
        } else {
            console.warn('No reports data available');
            reportsData = [];
            renderReports(reportsData);
        }
    } catch (error) {
        console.error('Failed to load reports:', error);
        showNotification('Failed to load reports. Please try again.', 'error');
        reportsData = [];
        renderReports(reportsData);
    }
}

// Filter reports
function filterReports(type) {
    currentFilter = type;
    
    // Update active tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Filter and render
    const filtered = type === 'all' ? reportsData : reportsData.filter(r => r.report_type === type);
    renderReports(filtered);
}

// Render reports
function renderReports(reports) {
    const container = document.getElementById('reportsContainer');
    container.innerHTML = '';
    
    if (reports.length === 0) {
        container.innerHTML = '<div class="empty-state"><p class="empty-state-description">No reports found</p></div>';
        return;
    }
    
    reports.forEach(report => {
        const reportCard = document.createElement('div');
        reportCard.style.cssText = 'border-bottom: 1px solid #BCCCDC; padding: 20px 0;';
        
        const typeClass = report.report_type.toLowerCase();
        
        reportCard.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: start;">
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
                        <h4 style="font-size: 16px; font-weight: 600; color: #1e293b; margin: 0;">${report.report_name}</h4>
                        <span class="report-badge ${typeClass}">${report.report_type}</span>
                    </div>
                    <div style="display: flex; gap: 30px; font-size: 13px; color: #64748b;">
                        <span>Generated: ${formatDate(report.generated_date)}</span>
                        <span>Records: ${report.records_count}</span>
                        ${report.total_value ? `<span>Value: ${formatCurrency(report.total_value)}</span>` : ''}
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span class="badge badge-success">${report.status}</span>
                </div>
            </div>
        `;
        
        container.appendChild(reportCard);
    });
}

// Show generate report modal
function showGenerateReportModal() {
    showNotification('Generate report feature coming soon!', 'info');
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadReports();
});
