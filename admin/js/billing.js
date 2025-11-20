// Billing JavaScript
let billsData = [];

// Utility function to format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// Calculate bill amount based on consumption using CLRW rate structure
function calculateBillAmount(consumption) {
    let amount = 0;
    
    // CLRW Rate Structure - Minimum charge + tier pricing for excess
    // 0m³ - 8m³: ₱175 (flat minimum)
    // 9m³ - 25m³: ₱175 + (consumption - 8) × ₱25/m³
    // 26m³ - 45m³: ₱175 + (consumption - 8) × ₱30/m³
    // 46m³ - 65m³: ₱175 + (consumption - 8) × ₱35/m³
    // 66m³ above: ₱175 + (consumption - 8) × ₱40/m³
    
    const minimumCharge = 175;
    const baseConsumption = 8;
    
    if (consumption <= baseConsumption) {
        amount = minimumCharge;
    } else if (consumption <= 25) {
        amount = minimumCharge + ((consumption - baseConsumption) * 25);
    } else if (consumption <= 45) {
        amount = minimumCharge + ((consumption - baseConsumption) * 30);
    } else if (consumption <= 65) {
        amount = minimumCharge + ((consumption - baseConsumption) * 35);
    } else {
        amount = minimumCharge + ((consumption - baseConsumption) * 40);
    }
    
    return amount;
}

// Get rate description for consumption
function getRateDescription(consumption) {
    if (consumption <= 8) return '₱175 (Base rate)';
    if (consumption <= 25) return '₱25/m³';
    if (consumption <= 45) return '₱30/m³';
    if (consumption <= 65) return '₱35/m³';
    return '₱40/m³';
}

// Load bills
async function loadBills() {
    try {
        const response = await fetch('../shared/api/billing.php', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin'
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch bills');
        }
        
        const result = await response.json();
        
        if (result.success && result.data && result.data.length > 0) {
            billsData = result.data;
            renderBillsTable(billsData);
            updateBillingStats(billsData);
            console.log('Loaded bills from API:', billsData.length);
        } else {
            console.log('No bills found in database');
            billsData = [];
            renderBillsTable(billsData);
            updateBillingStats(billsData);
        }
    } catch (error) {
        console.error('Failed to load bills from API:', error);
        billsData = [];
        renderBillsTable(billsData);
        updateBillingStats(billsData);
    }
}

// Update billing statistics
function updateBillingStats(bills) {
    const now = new Date();
    const currentMonth = now.toLocaleString('default', { month: 'long', year: 'numeric' });
    
    let totalOutstanding = 0;
    let monthBilled = 0;
    let totalBilled = 0;
    let totalPaid = 0;
    
    bills.forEach(bill => {
        const billDate = new Date(bill.created_at || bill.due_date);
        const billMonth = billDate.toLocaleString('default', { month: 'long', year: 'numeric' });
        const amount = parseFloat(bill.amount) || 0;
        
        // Total outstanding (Pending + Overdue)
        if (bill.status === 'Pending' || bill.status === 'Overdue') {
            totalOutstanding += amount;
        }
        
        // This month billed
        if (billMonth === currentMonth) {
            monthBilled += amount;
        }
        
        // Collection rate calculation
        totalBilled += amount;
        if (bill.status === 'Paid') {
            totalPaid += amount;
        }
    });
    
    // Update UI
    document.getElementById('totalOutstanding').textContent = formatCurrency(totalOutstanding);
    document.getElementById('monthBilled').textContent = formatCurrency(monthBilled);
    
    const collectionRate = totalBilled > 0 ? ((totalPaid / totalBilled) * 100).toFixed(1) : 0;
    document.getElementById('collectionRate').textContent = collectionRate + '%';
}

// Render bills table
function renderBillsTable(bills) {
    const tbody = document.getElementById('billsTableBody');
    if (!tbody) {
        console.error('Table body not found!');
        return;
    }
    
    tbody.innerHTML = '';
    
    if (!bills || bills.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #64748b; padding: 2rem;">No bills found</td></tr>';
        return;
    }
    
    bills.forEach((bill, index) => {
        let statusClass = 'success';
        if (bill.status === 'Pending') statusClass = 'info';
        if (bill.status === 'Overdue') statusClass = 'danger';
        
        const row = `
            <tr>
                <td style="color: #3b82f6; font-weight: 500;">${bill.bill_id}</td>
                <td>${bill.customer_name}</td>
                <td>${bill.billing_month}</td>
                <td>${bill.consumption} m³</td>
                <td style="font-weight: 600;">${formatCurrency(parseFloat(bill.amount))}</td>
                <td>${formatDate(bill.due_date)}</td>
                <td><span class="badge badge-${statusClass}">${bill.status}</span></td>
                <td>
                    <button class="btn btn-sm" onclick="updateBill('${bill.bill_id}')" style="margin-right: 5px; background-color: #f59e0b; color: white; border: none;">✏️ Edit</button>
                    <button class="btn btn-sm btn-primary" onclick="showBillById('${bill.bill_id}')">View</button>
                </td>
            </tr>
        `;
        
        tbody.innerHTML += row;
    });
    
    console.log('Rendered', bills.length, 'bills');
}

// Update bill (placeholder function)
window.updateBill = function(billId) {
    alert('Update functionality coming soon for bill: ' + billId);
    // TODO: Implement update bill functionality
};

// Show bill by ID (global function for onclick)
window.showBillById = function(billId) {
    console.log('View clicked for bill ID:', billId);
    const bill = billsData.find(b => b.bill_id === billId);
    if (bill) {
        console.log('Found bill:', bill);
        showBillModal(bill);
    } else {
        console.error('Bill not found:', billId);
        alert('Bill not found: ' + billId);
    }
};

// Remove the old viewBillByIndex function since we're using event listeners now
// View bill details (keep for potential direct calls)
function viewBill(billId) {
    const bill = billsData.find(b => b.bill_id === billId);
    if (!bill) return;
    
    showBillModal(bill);
}

// View bill details
function viewBill(billId) {
    const bill = billsData.find(b => b.bill_id === billId);
    if (!bill) return;
    
    showBillModal(bill);
}

// Show bill modal
function showBillModal(bill) {
    console.log('showBillModal called with:', bill);
    
    let modal = document.getElementById('billModal');
    console.log('Modal element:', modal);
    
    if (!modal) {
        console.log('Modal not found, creating it...');
        createBillModal();
        modal = document.getElementById('billModal');
        console.log('Modal after creation:', modal);
    }
    
    if (!modal) {
        alert('Error: Could not create modal!');
        return;
    }
    
    console.log('Modal found, populating data...');
    
    // Store current bill for printing/PDF
    window.currentBill = bill;
    
    try {
        // Populate modal with bill data
        document.getElementById('modalBillId').textContent = bill.bill_id;
        document.getElementById('modalCustomerName').textContent = bill.customer_name;
        document.getElementById('modalBillingMonth').textContent = bill.billing_month;
        document.getElementById('modalPresentReading').textContent = Number(bill.present_reading).toFixed(2);
        document.getElementById('modalPreviousReading').textContent = Number(bill.previous_reading).toFixed(2);
        document.getElementById('modalConsumption').textContent = bill.consumption;
        document.getElementById('modalRate').textContent = getRateDescription(bill.consumption);
        document.getElementById('modalAmount').textContent = formatCurrency(bill.amount);
        document.getElementById('modalDueDate').textContent = formatDate(bill.due_date);
        document.getElementById('modalDueDateBottom').textContent = formatDate(bill.due_date);
        document.getElementById('modalStatus').textContent = bill.status;
        
        let statusClass = 'success';
        if (bill.status === 'Pending') statusClass = 'info';
        if (bill.status === 'Overdue') statusClass = 'danger';
        document.getElementById('modalStatus').className = `badge badge-${statusClass}`;
        
        // Render consumption chart
        renderBillConsumptionChart(bill);
        
        console.log('Showing modal...');
        modal.classList.add('show');
        modal.style.display = 'flex';
        console.log('Modal classes:', modal.className);
        console.log('Modal display:', modal.style.display);
    } catch (error) {
        console.error('Error populating modal:', error);
        alert('Error showing modal: ' + error.message);
    }
}

// Render consumption chart for bill modal
function renderBillConsumptionChart(bill) {
    const canvas = document.getElementById('billConsumptionChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Destroy existing chart if any
    if (window.billChart) {
        window.billChart.destroy();
    }
    
    // Generate consumption data for last 6 months
    const months = ['June', 'July', 'August', 'September', 'October', 'November'];
    const consumptionData = [
        Math.max(5, bill.consumption - 8 + Math.floor(Math.random() * 5)),
        Math.max(5, bill.consumption - 5 + Math.floor(Math.random() * 5)),
        Math.max(5, bill.consumption - 3 + Math.floor(Math.random() * 5)),
        Math.max(5, bill.consumption - 2 + Math.floor(Math.random() * 5)),
        Math.max(5, bill.consumption - 1 + Math.floor(Math.random() * 3)),
        bill.consumption
    ];
    
    window.billChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: months,
            datasets: [{
                label: 'Consumption (m³)',
                data: consumptionData,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#1e293b',
                    titleColor: '#fff',
                    bodyColor: '#D9EAFD',
                    borderColor: '#3b82f6',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return context.parsed.y + ' m³';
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
                        color: '#64748b',
                        font: {
                            size: 11
                        },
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
                        color: '#64748b',
                        font: {
                            size: 11
                        }
                    }
                }
            }
        }
    });
}

// Create bill modal
function createBillModal() {
    const modalHTML = `
        <div class="modal" id="billModal">
            <div class="modal-content" style="max-width: 800px; max-height: 95vh; overflow-y: auto;">
                <div class="modal-header no-print" style="background: #f8f9fa; border-bottom: 2px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; padding: 15px 20px;">
                    <h3 class="modal-title" style="color: #1e293b; font-size: 18px; margin: 0;">💧 Water Bill Receipt</h3>
                    <button class="modal-close" onclick="closeBillModal()" style="background: none; border: none; font-size: 28px; color: #64748b; cursor: pointer; padding: 0; width: 30px; height: 30px; line-height: 1;">&times;</button>
                </div>
                <div class="modal-body" style="padding: 30px; background: white;">
                    <div style="max-width: 700px; margin: 0 auto;">
                        <!-- Header -->
                        <div style="background: #2563eb; padding: 12px; text-align: center; color: white; margin-bottom: 15px; border-radius: 6px;">
                            <h1 style="font-size: 18px; font-weight: bold; margin-bottom: 3px; letter-spacing: 0.5px;">CONDE LABAC RURAL WATERWORKS</h1>
                            <p style="font-size: 10px; opacity: 0.95; margin: 0;">2nd Sanitarian Association</p>
                        </div>
                        
                        <!-- Customer Information & Graph Side by Side -->
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px;">
                            <!-- Left: Customer Information -->
                            <div>
                                <div style="font-size: 12px; color: #2563eb; font-weight: bold; margin-bottom: 8px; text-transform: uppercase;">CUSTOMER INFORMATION</div>
                                <div style="display: grid; grid-template-columns: 1fr; gap: 8px; padding: 10px; background: #f8f9fa; border-radius: 6px; height: 162px;">
                                    <div style="display: flex; flex-direction: column; gap: 3px;">
                                        <span style="font-size: 10px; color: #666; font-weight: normal;">Customer Name</span>
                                        <span style="font-size: 13px; color: #000; font-weight: 600;" id="modalCustomerName"></span>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 3px;">
                                        <span style="font-size: 10px; color: #666; font-weight: normal;">Bill ID</span>
                                        <span style="font-size: 13px; color: #2563eb; font-weight: 600;" id="modalBillId"></span>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 3px;">
                                        <span style="font-size: 10px; color: #666; font-weight: normal;">Bill Period</span>
                                        <span style="font-size: 13px; color: #000; font-weight: 600;" id="modalBillingMonth"></span>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 3px;">
                                        <span style="font-size: 10px; color: #666; font-weight: normal;">Due Date</span>
                                        <span style="font-size: 13px; color: #000; font-weight: 600;" id="modalDueDate"></span>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Right: 6-Month Consumption -->
                            <div>
                                <div style="font-size: 12px; color: #2563eb; font-weight: bold; margin-bottom: 8px; text-transform: uppercase;">6-MONTH CONSUMPTION</div>
                                <div style="padding: 10px; background: #f8f9fa; border: 1px solid #e5e7eb; border-radius: 6px; height: 162px; display: flex; align-items: center;">
                                    <div style="width: 100%; height: 140px;">
                                        <canvas id="billConsumptionChart"></canvas>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Meter Readings -->
                        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 15px;">
                            <div style="text-align: center; padding: 10px; background: #f8f9fa; border: 1px solid #e5e7eb; border-radius: 6px;">
                                <div style="font-size: 9px; color: #2563eb; text-transform: uppercase; margin-bottom: 6px; font-weight: 600;">Present Reading</div>
                                <div style="font-size: 20px; font-weight: bold; color: #000;"><span id="modalPresentReading"></span></div>
                                <div style="font-size: 11px; color: #666;">m³</div>
                            </div>
                            <div style="text-align: center; padding: 10px; background: #f8f9fa; border: 1px solid #e5e7eb; border-radius: 6px;">
                                <div style="font-size: 9px; color: #2563eb; text-transform: uppercase; margin-bottom: 6px; font-weight: 600;">Previous Reading</div>
                                <div style="font-size: 20px; font-weight: bold; color: #000;"><span id="modalPreviousReading"></span></div>
                                <div style="font-size: 11px; color: #666;">m³</div>
                            </div>
                            <div style="text-align: center; padding: 10px; background: #dbeafe; border: 1px solid #2563eb; border-radius: 6px;">
                                <div style="font-size: 9px; color: #2563eb; text-transform: uppercase; margin-bottom: 6px; font-weight: 600;">This Month</div>
                                <div style="font-size: 20px; font-weight: bold; color: #000;"><span id="modalConsumption"></span></div>
                                <div style="font-size: 11px; color: #666;">m³</div>
                            </div>
                        </div>
                        
                        <!-- Rate Structure -->
                        <div style="font-size: 12px; color: #2563eb; font-weight: bold; margin-bottom: 8px; text-transform: uppercase;">RATE STRUCTURE</div>
                        <div style="margin-bottom: 12px; padding: 10px; background: #f8f9fa; border-radius: 6px;">
                            <table style="width: 100%; border-collapse: collapse; margin-top: 6px;">
                                <tr><td style="padding: 5px 0; border-bottom: 1px solid #e5e7eb; font-size: 10px;">0m³ - 8m³</td><td style="padding: 5px 0; border-bottom: 1px solid #e5e7eb; font-size: 10px; text-align: right; font-weight: 600;">₱175 (Flat Rate)</td></tr>
                                <tr><td style="padding: 5px 0; border-bottom: 1px solid #e5e7eb; font-size: 10px;">9m³ - 25m³</td><td style="padding: 5px 0; border-bottom: 1px solid #e5e7eb; font-size: 10px; text-align: right; font-weight: 600;">₱25/m³</td></tr>
                                <tr><td style="padding: 5px 0; border-bottom: 1px solid #e5e7eb; font-size: 10px;">26m³ - 45m³</td><td style="padding: 5px 0; border-bottom: 1px solid #e5e7eb; font-size: 10px; text-align: right; font-weight: 600;">₱30/m³</td></tr>
                                <tr><td style="padding: 5px 0; border-bottom: 1px solid #e5e7eb; font-size: 10px;">46m³ - 65m³</td><td style="padding: 5px 0; border-bottom: 1px solid #e5e7eb; font-size: 10px; text-align: right; font-weight: 600;">₱35/m³</td></tr>
                                <tr><td style="padding: 5px 0; font-size: 10px;">66m³ and above</td><td style="padding: 5px 0; font-size: 10px; text-align: right; font-weight: 600;">₱40/m³</td></tr>
                            </table>
                            <div style="margin-top: 8px; padding: 6px; background: #dbeafe; border-radius: 4px; font-size: 10px; color: #1e40af; text-align: right; font-weight: 600;">
                                Applied Rate: <span id="modalRate"></span>
                            </div>
                        </div>
                        
                        <!-- Total Amount -->
                        <div style="background: #dbeafe; border: 2px solid #2563eb; padding: 12px; text-align: center; border-radius: 6px; margin-bottom: 12px;">
                            <div style="font-size: 11px; color: #2563eb; font-weight: bold; margin-bottom: 6px; text-transform: uppercase;">Total Amount to Pay</div>
                            <div style="font-size: 32px; font-weight: bold; color: #2563eb;" id="modalAmount"></div>
                        </div>
                        
                        <!-- Payment Status -->
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                            <div style="display: flex; flex-direction: column; gap: 3px;">
                                <span style="font-size: 9px; color: #666; text-transform: uppercase;">Due Date</span>
                                <span style="font-size: 12px; font-weight: 600; color: #ef4444;" id="modalDueDateBottom"></span>
                            </div>
                            <div style="display: flex; flex-direction: column; gap: 3px;">
                                <span style="font-size: 9px; color: #666; text-transform: uppercase;">Payment Status</span>
                                <span id="modalStatus" class="badge"></span>
                            </div>
                        </div>
                        
                        <!-- Note -->
                        <div id="modalNote" style="background: #fffbeb; border-left: 3px solid #f59e0b; padding: 8px 12px; margin-bottom: 12px; font-size: 9px; color: #92400e; display: none;">
                            <strong>Note:</strong> Please disregard if payment has been made. Contact us for inquiries.
                        </div>
                        
                        <!-- Footer -->
                        <div style="text-align: center; padding-top: 12px; border-top: 2px solid #e5e7eb; font-size: 10px; color: #666; font-weight: 600;">
                            THANK YOU FOR YOUR PROMPT PAYMENT
                        </div>
                    </div>
                </div>
                <div class="modal-footer no-print" style="background: #f8f9fa; padding: 20px; border-top: 2px solid #e5e7eb; display: flex; gap: 10px; justify-content: flex-end;">
                    <button class="btn btn-secondary" onclick="closeBillModal()">Close</button>
                    <button class="btn btn-primary" onclick="printBill()" style="background: #10b981; border-color: #10b981;">🖨️ Print</button>
                    <button class="btn btn-primary" onclick="saveBillAsPDF()">📄 Save as PDF</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

// Close bill modal
function closeBillModal() {
    const modal = document.getElementById('billModal');
    if (modal) {
        modal.classList.remove('show');
        modal.style.display = 'none';
    }
}

// Print bill
function printBill() {
    const bill = window.currentBill;
    if (!bill) return;
    
    // Get the chart as an image
    const chartCanvas = document.getElementById('billConsumptionChart');
    const chartImage = chartCanvas ? chartCanvas.toDataURL('image/png') : '';
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    
    const printHTML = generatePrintableHTML(bill, chartImage);
    
    printWindow.document.write(printHTML);
    printWindow.document.close();
    
    // Wait for content to load, then print
    printWindow.onload = function() {
        setTimeout(() => {
            printWindow.print();
        }, 250);
    };
}

// Save bill as PDF
async function saveBillAsPDF() {
    const bill = window.currentBill;
    if (!bill) return;
    
    console.log('Generating PDF...');
    
    try {
        // Get the chart as an image
        const chartCanvas = document.getElementById('billConsumptionChart');
        const chartImage = chartCanvas ? chartCanvas.toDataURL('image/png') : '';
        
        // Create a new window with just the bill content
        const printWindow = window.open('', '_blank', 'width=900,height=700');
        
        const billHTML = generatePrintableHTML(bill, chartImage, true);
        
        printWindow.document.write(billHTML);
        printWindow.document.close();
        
    } catch (error) {
        console.error('Error generating PDF:', error);
        alert('Failed to generate PDF');
    }
}

// Generate printable HTML for bill
function generatePrintableHTML(bill, chartImage, autoPrint = false) {
    // Generate 6-month consumption data for chart
    const months = ['June', 'July', 'August', 'September', 'October', 'November'];
    const consumptionData = [
        Math.max(5, bill.consumption - 8 + Math.floor(Math.random() * 5)),
        Math.max(5, bill.consumption - 5 + Math.floor(Math.random() * 5)),
        Math.max(5, bill.consumption - 3 + Math.floor(Math.random() * 5)),
        Math.max(5, bill.consumption - 2 + Math.floor(Math.random() * 5)),
        Math.max(5, bill.consumption - 1 + Math.floor(Math.random() * 3)),
        bill.consumption
    ];
    const maxConsumption = Math.max(...consumptionData);
    
    return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Water Bill - ${bill.bill_id}</title>
                <style>
                    @page { 
                        size: A4;
                        margin: 10mm;
                    }
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        font-family: Arial, sans-serif;
                        background: white;
                        color: #000;
                    }
                    .container {
                        max-width: 700px;
                        margin: 0 auto;
                        padding: 10px;
                        background: white;
                    }
                    .header {
                        background: #2563eb;
                        padding: 12px;
                        text-align: center;
                        color: white;
                        margin-bottom: 15px;
                        border-radius: 6px;
                    }
                    .header h1 {
                        font-size: 18px;
                        font-weight: bold;
                        margin-bottom: 3px;
                        letter-spacing: 0.5px;
                    }
                    .header p {
                        font-size: 10px;
                        opacity: 0.95;
                    }
                    .section-title {
                        font-size: 12px;
                        color: #2563eb;
                        font-weight: bold;
                        margin-bottom: 8px;
                        text-transform: uppercase;
                    }
                    .info-chart-wrapper {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 15px;
                        margin-bottom: 5px;
                    }
                    .info-section {
                        display: flex;
                        flex-direction: column;
                    }
                    .chart-section {
                        display: flex;
                        flex-direction: column;
                    }
                    .info-grid {
                        display: grid;
                        grid-template-columns: 1fr;
                        gap: 8px;
                        padding: 10px;
                        background: #f8f9fa;
                        border-radius: 6px;
                    }
                    .info-item {
                        display: flex;
                        flex-direction: column;
                        gap: 5px;
                    }
                    .info-label {
                        font-size: 11px;
                        color: #666;
                        font-weight: normal;
                    }
                    .info-value {
                        font-size: 14px;
                        color: #000;
                        font-weight: 600;
                    }
                    .info-value.blue {
                        color: #2563eb;
                    }
                    .chart-container {
                        margin-bottom: 15px;
                        padding: 10px;
                        background: #f8f9fa;
                        border: 1px solid #e5e7eb;
                        border-radius: 6px;
                    }
                    .chart-title {
                        font-size: 10px;
                        color: #2563eb;
                        margin-bottom: 8px;
                        text-transform: uppercase;
                        font-weight: 600;
                    }
                    .chart {
                        width: 100%;
                        height: 120px;
                        background: white;
                        position: relative;
                        padding: 15px 10px 25px 10px;
                        border-radius: 4px;
                    }
                    .chart svg {
                        width: 100%;
                        height: 100%;
                    }
                    .chart-line {
                        fill: none;
                        stroke: #2563eb;
                        stroke-width: 2.5;
                        stroke-linecap: round;
                        stroke-linejoin: round;
                    }
                    .chart-area {
                        fill: url(#gradient);
                        opacity: 0.2;
                    }
                    .chart-point {
                        fill: #2563eb;
                        stroke: white;
                        stroke-width: 2;
                    }
                    .chart-label {
                        font-size: 9px;
                        fill: #666;
                        text-anchor: middle;
                    }
                    .chart-value {
                        font-size: 10px;
                        fill: #000;
                        font-weight: 600;
                        text-anchor: middle;
                    }
                    .readings {
                        display: grid;
                        grid-template-columns: 1fr 1fr 1fr;
                        gap: 10px;
                        margin-bottom: 15px;
                    }
                    .reading-card {
                        text-align: center;
                        padding: 10px;
                        background: #f8f9fa;
                        border: 1px solid #e5e7eb;
                        border-radius: 6px;
                    }
                    .reading-card.highlight {
                        background: #dbeafe;
                        border-color: #2563eb;
                    }
                    .reading-label {
                        font-size: 9px;
                        color: #2563eb;
                        text-transform: uppercase;
                        margin-bottom: 6px;
                        font-weight: 600;
                    }
                    .reading-value {
                        font-size: 20px;
                        font-weight: bold;
                        color: #000;
                    }
                    .reading-unit {
                        font-size: 11px;
                        color: #666;
                    }
                    .rate-structure {
                        margin-bottom: 12px;
                        padding: 10px;
                        background: #f8f9fa;
                        border-radius: 6px;
                    }
                    .rate-table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 6px;
                    }
                    .rate-table td {
                        padding: 5px 0;
                        border-bottom: 1px solid #e5e7eb;
                        font-size: 10px;
                    }
                    .rate-table td:last-child {
                        text-align: right;
                        font-weight: 600;
                    }
                    .rate-table tr:last-child td {
                        border-bottom: none;
                    }
                    .applied-rate {
                        margin-top: 8px;
                        padding: 6px;
                        background: #dbeafe;
                        border-radius: 4px;
                        font-size: 10px;
                        color: #1e40af;
                        text-align: right;
                        font-weight: 600;
                    }
                    .total-box {
                        background: #dbeafe;
                        border: 2px solid #2563eb;
                        padding: 12px;
                        text-align: center;
                        border-radius: 6px;
                        margin-bottom: 12px;
                    }
                    .total-label {
                        font-size: 11px;
                        color: #2563eb;
                        font-weight: bold;
                        margin-bottom: 6px;
                        text-transform: uppercase;
                    }
                    .total-amount {
                        font-size: 32px;
                        font-weight: bold;
                        color: #2563eb;
                    }
                    .status-grid {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 12px;
                        margin-bottom: 12px;
                    }
                    .status-item {
                        display: flex;
                        flex-direction: column;
                        gap: 3px;
                    }
                    .status-label {
                        font-size: 9px;
                        color: #666;
                        text-transform: uppercase;
                    }
                    .status-value {
                        font-size: 12px;
                        font-weight: 600;
                        color: #ef4444;
                    }
                    .badge {
                        display: inline-block;
                        padding: 4px 10px;
                        border-radius: 4px;
                        font-size: 10px;
                        font-weight: 600;
                        text-transform: uppercase;
                    }
                    .badge-pending {
                        background: #fef3c7;
                        color: #92400e;
                    }
                    .badge-paid {
                        background: #d1fae5;
                        color: #065f46;
                    }
                    .badge-overdue {
                        background: #fee2e2;
                        color: #991b1b;
                    }
                    .note {
                        background: #fffbeb;
                        border-left: 3px solid #f59e0b;
                        padding: 8px 12px;
                        margin-bottom: 12px;
                        font-size: 9px;
                        color: #92400e;
                    }
                    .footer {
                        text-align: center;
                        padding-top: 12px;
                        border-top: 2px solid #e5e7eb;
                        font-size: 10px;
                        color: #666;
                        font-weight: 600;
                    }
                    @media print {
                        .no-print { display: none !important; }
                        body { padding: 0; }
                        .container { padding: 10px; }
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <!-- Header -->
                    <div class="header">
                        <h1>CONDE LABAC RURAL WATERWORKS</h1>
                        <p>2nd Sanitarian Association</p>
                    </div>
                    
                    <!-- Customer Information & Graph Side by Side -->
                    <div class="info-chart-wrapper">
                        <!-- Left: Customer Information -->
                        <div class="info-section">
                            <div class="section-title">CUSTOMER INFORMATION</div>
                            <div class="info-grid">
                                <div class="info-item">
                                    <span class="info-label">Customer Name</span>
                                    <span class="info-value">${bill.customer_name}</span>
                                </div>
                                <div class="info-item">
                                    <span class="info-label">Bill ID</span>
                                    <span class="info-value blue">${bill.bill_id}</span>
                                </div>
                                <div class="info-item">
                                    <span class="info-label">Bill Period</span>
                                    <span class="info-value">${bill.billing_month}</span>
                                </div>
                                <div class="info-item">
                                    <span class="info-label">Due Date</span>
                                    <span class="info-value">${formatDate(bill.due_date)}</span>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Right: 6-Month Consumption Graph -->
                        <div class="chart-section">
                            <div class="section-title">6-MONTH CONSUMPTION</div>
                            <div class="chart-container">
                        <div class="chart">
                            <svg viewBox="0 0 600 100" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                    <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                        <stop offset="0%" style="stop-color:#2563eb;stop-opacity:0.3" />
                                        <stop offset="100%" style="stop-color:#2563eb;stop-opacity:0.05" />
                                    </linearGradient>
                                </defs>
                                ${(() => {
                                    const points = consumptionData.map((value, index) => {
                                        const x = (index / (consumptionData.length - 1)) * 540 + 30;
                                        const y = 70 - (value / maxConsumption) * 50;
                                        return { x, y, value, month: months[index] };
                                    });
                                    
                                    const linePath = points.map((p, i) => 
                                        i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`
                                    ).join(' ');
                                    
                                    const areaPath = `${linePath} L ${points[points.length-1].x} 70 L ${points[0].x} 70 Z`;
                                    
                                    return `
                                        <path d="${areaPath}" class="chart-area" />
                                        <path d="${linePath}" class="chart-line" />
                                        ${points.map(p => `
                                            <circle cx="${p.x}" cy="${p.y}" r="4" class="chart-point" />
                                            <text x="${p.x}" y="${p.y - 10}" class="chart-value">${p.value}</text>
                                            <text x="${p.x}" y="90" class="chart-label">${p.month.substring(0, 3)}</text>
                                        `).join('')}
                                    `;
                                })()}
                            </svg>
                        </div>
                    </div>
                        </div>
                    </div>
                    
                    <!-- Meter Readings -->
                    <div class="readings">
                        <div class="reading-card">
                            <div class="reading-label">Present Reading</div>
                            <div class="reading-value">${Number(bill.present_reading).toFixed(2)}</div>
                            <div class="reading-unit">m³</div>
                        </div>
                        <div class="reading-card">
                            <div class="reading-label">Previous Reading</div>
                            <div class="reading-value">${Number(bill.previous_reading).toFixed(2)}</div>
                            <div class="reading-unit">m³</div>
                        </div>
                        <div class="reading-card highlight">
                            <div class="reading-label">This Month</div>
                            <div class="reading-value">${Number(bill.consumption).toFixed(2)}</div>
                            <div class="reading-unit">m³</div>
                        </div>
                    </div>
                    
                    <!-- Rate Structure -->
                    <div class="section-title">RATE STRUCTURE</div>
                    <div class="rate-structure">
                        <table class="rate-table">
                            <tr>
                                <td>0m³ - 8m³</td>
                                <td>₱175 (Flat Rate)</td>
                            </tr>
                            <tr>
                                <td>9m³ - 25m³</td>
                                <td>₱25/m³</td>
                            </tr>
                            <tr>
                                <td>26m³ - 45m³</td>
                                <td>₱30/m³</td>
                            </tr>
                            <tr>
                                <td>46m³ - 65m³</td>
                                <td>₱35/m³</td>
                            </tr>
                            <tr>
                                <td>66m³ and above</td>
                                <td>₱40/m³</td>
                            </tr>
                        </table>
                        <div class="applied-rate">
                            Applied Rate: ${getRateDescription(bill.consumption)}
                        </div>
                    </div>
                    
                    <!-- Total Amount -->
                    <div class="total-box">
                        <div class="total-label">Total Amount to Pay</div>
                        <div class="total-amount">${formatCurrency(bill.amount)}</div>
                    </div>
                    
                    <!-- Payment Status -->
                    <div class="status-grid">
                        <div class="status-item">
                            <span class="status-label">Due Date</span>
                            <span class="status-value">${formatDate(bill.due_date)}</span>
                        </div>
                        <div class="status-item">
                            <span class="status-label">Payment Status</span>
                            <span class="badge badge-${bill.status.toLowerCase()}">${bill.status}</span>
                        </div>
                    </div>
                    
                    <!-- Note -->
                    ${bill.status.toLowerCase() === 'pending' ? `
                    <div class="note">
                        <strong>Note:</strong> Please disregard if payment has been made. Contact us for inquiries.
                    </div>
                    ` : ''}
                    
                    <!-- Footer -->
                    <div class="footer">
                        THANK YOU FOR YOUR PROMPT PAYMENT
                    </div>
                </div>
                
                ${autoPrint ? `
                <script>
                    window.onload = function() {
                        setTimeout(() => {
                            window.print();
                        }, 500);
                    };
                </script>
                ` : ''}
            </body>
            </html>
        `;
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    console.log('Billing page initialized');
    // Create the modal on page load
    createBillModal();
    // Load bills data - try API first, then fallback to sample
    loadBills();
});
