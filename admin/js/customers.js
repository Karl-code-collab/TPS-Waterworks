// Customers JavaScript
let customersData = [];

// Load customers
async function loadCustomers() {
    try {
        const response = await fetch('../shared/api/customers.php', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin'
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch customers');
        }
        
        const result = await response.json();
        
        if (result.success && result.data) {
            customersData = result.data;
            renderCustomersTable(customersData);
        } else {
            console.warn('No customer data available');
            customersData = [];
            renderCustomersTable(customersData);
        }
    } catch (error) {
        console.error('Failed to load customers:', error);
        showNotification('Failed to load customers. Please try again.', 'error');
        customersData = [];
        renderCustomersTable(customersData);
    }
}

// Render customers table
function renderCustomersTable(customers) {
    const tbody = document.getElementById('customersTableBody');
    tbody.innerHTML = '';
    
    if (!customers || customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #64748b; padding: 2rem;">No customers found</td></tr>';
        return;
    }
    
    customers.forEach(customer => {
        const tr = document.createElement('tr');
        let statusClass = 'success';
        if (customer.status === 'Overdue') statusClass = 'warning';
        if (customer.status === 'Suspended') statusClass = 'danger';
        
        tr.innerHTML = `
            <td style="color: #3b82f6; font-weight: 500;">${customer.customer_id}</td>
            <td>${customer.name}</td>
            <td>${customer.address || 'N/A'}</td>
            <td>${customer.contact || 'N/A'}</td>
            <td><span class="badge badge-${statusClass}">${customer.status}</span></td>
            <td style="font-weight: 600;">${formatCurrency(parseFloat(customer.balance || 0))}</td>
            <td>
                <div class="action-menu">
                    <button class="action-button" type="button">⋮</button>
                    <div class="action-dropdown" id="action-${customer.customer_id}">
                        <button type="button">
                            <span>👁️</span> View Details
                        </button>
                        <button type="button">
                            <span>✏️</span> Edit Customer
                        </button>
                        <button type="button">
                            <span>📄</span> View Bills
                        </button>
                        <button type="button" class="danger">
                            <span>🗑️</span> Delete
                        </button>
                    </div>
                </div>
            </td>
        `;
        
        // Add event listeners after creating the row
        tbody.appendChild(tr);
        
        // Get the action button and dropdown for this row
        const actionButton = tr.querySelector('.action-button');
        const dropdown = tr.querySelector('.action-dropdown');
        const buttons = dropdown.querySelectorAll('button');
        
        // Add click event to action button
        actionButton.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleActionMenu(dropdown);
        });
        
        // Add click events to dropdown buttons
        buttons[0].addEventListener('click', () => viewCustomer(customer.customer_id));
        buttons[1].addEventListener('click', () => editCustomer(customer.customer_id));
        buttons[2].addEventListener('click', () => viewCustomerBills(customer.customer_id));
        buttons[3].addEventListener('click', () => deleteCustomer(customer.customer_id));
    });
}

// Search customers
document.getElementById('searchInput')?.addEventListener('input', function(e) {
    const searchTerm = e.target.value.toLowerCase();
    const filtered = customersData.filter(customer => 
        customer.name.toLowerCase().includes(searchTerm) ||
        customer.customer_id.toLowerCase().includes(searchTerm)
    );
    renderCustomersTable(filtered);
});

// Show add customer modal
function showAddCustomerModal() {
    const modal = document.getElementById('addCustomerModal');
    modal.classList.add('show');
}

// Close add customer modal
function closeAddCustomerModal() {
    const modal = document.getElementById('addCustomerModal');
    modal.classList.remove('show');
    setTimeout(() => {
        document.getElementById('addCustomerForm').reset();
    }, 300);
}

// Save customer
async function saveCustomer() {
    const form = document.getElementById('addCustomerForm');
    const formData = new FormData(form);
    
    const name = formData.get('name');
    const address = formData.get('address');
    const contact = formData.get('contact');
    const email = formData.get('email');
    const meterNumber = formData.get('meter_number');
    const meterType = formData.get('meter_type');
    const installationDate = formData.get('installation_date');
    
    // Validate required fields
    if (!name || !address || !meterNumber || !meterType || !installationDate) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }
    
    const customerData = {
        name: name,
        address: address,
        contact: contact,
        email: email,
        meter_number: meterNumber,
        meter_type: meterType,
        installation_date: installationDate
    };
    
    try {
        const response = await fetch('../shared/api/customers.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            body: JSON.stringify(customerData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Customer added successfully!');
            closeAddCustomerModal();
            loadCustomers();
        } else {
            showNotification(result.message || 'Failed to add customer', 'error');
        }
    } catch (error) {
        console.error('Error adding customer:', error);
        showNotification('Failed to add customer. Please try again.', 'error');
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadCustomers();
    
    // Close action menus when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.action-menu')) {
            closeAllActionMenus();
        }
    });
});

// Toggle action menu
function toggleActionMenu(menu) {
    const allMenus = document.querySelectorAll('.action-dropdown');
    
    // Close all other menus
    allMenus.forEach(m => {
        if (m !== menu) {
            m.classList.remove('show');
            m.classList.remove('show-above');
        }
    });
    
    // Toggle current menu
    const isShowing = menu.classList.contains('show');
    
    if (!isShowing) {
        // Check if dropdown would go off-screen
        const button = menu.previousElementSibling; // Get the action button
        const buttonRect = button.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const dropdownHeight = 150; // Approximate height of dropdown
        
        // If dropdown would go below viewport or near bottom, show it above
        if (buttonRect.bottom + dropdownHeight > viewportHeight - 20) {
            menu.classList.add('show-above');
        } else {
            menu.classList.remove('show-above');
        }
        
        menu.classList.add('show');
    } else {
        menu.classList.remove('show');
        menu.classList.remove('show-above');
    }
}

// Close all action menus
function closeAllActionMenus() {
    const allMenus = document.querySelectorAll('.action-dropdown');
    allMenus.forEach(m => {
        m.classList.remove('show');
        m.classList.remove('show-above');
    });
}

// View customer details
function viewCustomer(customerId) {
    closeAllActionMenus();
    const customer = customersData.find(c => c.customer_id === customerId);
    if (!customer) return;
    
    // Populate modal with customer data
    document.getElementById('viewCustomerId').textContent = customer.customer_id;
    document.getElementById('viewCustomerName').textContent = customer.name;
    document.getElementById('viewCustomerAddress').textContent = customer.address || 'N/A';
    document.getElementById('viewCustomerContact').textContent = customer.contact || 'N/A';
    document.getElementById('viewCustomerEmail').textContent = customer.email || 'N/A';
    
    // Status with badge
    const statusElement = document.getElementById('viewCustomerStatus');
    let statusClass = 'success';
    if (customer.status === 'Overdue') statusClass = 'warning';
    if (customer.status === 'Suspended') statusClass = 'danger';
    statusElement.innerHTML = `<span class="badge badge-${statusClass}">${customer.status}</span>`;
    
    document.getElementById('viewCustomerBalance').textContent = formatCurrency(parseFloat(customer.balance || 0));
    document.getElementById('viewCustomerCreated').textContent = customer.created_at ? formatDateTime(customer.created_at) : 'N/A';
    
    // Store customer ID for edit button
    document.getElementById('viewCustomerModal').dataset.customerId = customerId;
    
    // Show modal
    document.getElementById('viewCustomerModal').classList.add('show');
}

// Edit customer
function editCustomer(customerId) {
    closeAllActionMenus();
    const customer = customersData.find(c => c.customer_id === customerId);
    if (!customer) return;
    
    // Populate edit form
    document.getElementById('editCustomerId').value = customer.customer_id;
    document.getElementById('editCustomerName').value = customer.name;
    document.getElementById('editCustomerAddress').value = customer.address || '';
    document.getElementById('editCustomerContact').value = customer.contact || '';
    document.getElementById('editCustomerEmail').value = customer.email || '';
    document.getElementById('editCustomerStatus').value = customer.status;
    document.getElementById('editMeterNumber').value = customer.meter_number || '';
    document.getElementById('editMeterType').value = customer.meter_type || 'Digital';
    document.getElementById('editInstallationDate').value = customer.installation_date || '';
    
    // Show modal
    document.getElementById('editCustomerModal').classList.add('show');
}

// View customer bills
function viewCustomerBills(customerId) {
    closeAllActionMenus();
    // Redirect to billing page with customer filter
    window.location.href = `billing.html?customer=${customerId}`;
}

// Delete customer
async function deleteCustomer(customerId) {
    closeAllActionMenus();
    const customer = customersData.find(c => c.customer_id === customerId);
    if (!customer) return;
    
    if (!confirm(`Are you sure you want to delete customer "${customer.name}"?\n\nThis action cannot be undone.`)) {
        return;
    }
    
    try {
        const response = await fetch('../shared/api/customers.php', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            body: JSON.stringify({ customer_id: customerId })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Customer deleted successfully!');
            loadCustomers();
        } else {
            showNotification(result.message || 'Failed to delete customer', 'error');
        }
    } catch (error) {
        console.error('Error deleting customer:', error);
        showNotification('Failed to delete customer. Please try again.', 'error');
    }
}

// Close view customer modal
function closeViewCustomerModal() {
    document.getElementById('viewCustomerModal').classList.remove('show');
}

// Edit customer from view modal
function editCustomerFromView() {
    const customerId = document.getElementById('viewCustomerModal').dataset.customerId;
    closeViewCustomerModal();
    setTimeout(() => {
        editCustomer(customerId);
    }, 100);
}

// Close edit customer modal
function closeEditCustomerModal() {
    document.getElementById('editCustomerModal').classList.remove('show');
}

// Update customer
async function updateCustomer() {
    const customerId = document.getElementById('editCustomerId').value;
    const name = document.getElementById('editCustomerName').value;
    const address = document.getElementById('editCustomerAddress').value;
    const contact = document.getElementById('editCustomerContact').value;
    const email = document.getElementById('editCustomerEmail').value;
    const status = document.getElementById('editCustomerStatus').value;
    const meterNumber = document.getElementById('editMeterNumber').value;
    const meterType = document.getElementById('editMeterType').value;
    const installationDate = document.getElementById('editInstallationDate').value;
    
    if (!name || !address || !meterNumber || !meterType || !installationDate) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }
    
    const customerData = {
        customer_id: customerId,
        name: name,
        address: address,
        contact: contact,
        email: email,
        status: status,
        meter_number: meterNumber,
        meter_type: meterType,
        installation_date: installationDate
    };
    
    try {
        const response = await fetch('../shared/api/customers.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            body: JSON.stringify(customerData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Customer updated successfully!');
            closeEditCustomerModal();
            loadCustomers();
        } else {
            showNotification(result.message || 'Failed to update customer', 'error');
        }
    } catch (error) {
        console.error('Error updating customer:', error);
        showNotification('Failed to update customer. Please try again.', 'error');
    }
}
