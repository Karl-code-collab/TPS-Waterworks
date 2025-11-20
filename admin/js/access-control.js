// Access Control JavaScript
let usersData = [];

// Load users
async function loadUsers() {
    try {
        const response = await fetch('../shared/api/users.php', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin'
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch users');
        }
        
        const result = await response.json();
        
        if (result.success && result.data) {
            usersData = result.data;
            renderUsersTable(usersData);
        } else {
            console.warn('No users data available');
            usersData = [];
            renderUsersTable(usersData);
        }
    } catch (error) {
        console.error('Failed to load users:', error);
        showNotification('Failed to load users. Please try again.', 'error');
        usersData = [];
        renderUsersTable(usersData);
    }
}

// Render users table
function renderUsersTable(users) {
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';
    
    if (!users || users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px; color: #9AA6B2;">No users found. Click "Add User" to create one.</td></tr>';
        return;
    }
    
    users.forEach(user => {
        const tr = document.createElement('tr');
        
        let roleBadge = 'danger';
        if (user.role === 'Staff') roleBadge = 'info';
        if (user.role === 'Collector') roleBadge = 'success';
        
        let statusBadge = user.status === 'Active' ? 'success' : 'secondary';
        
        tr.innerHTML = `
            <td style="color: #3b82f6; font-weight: 500;">${user.user_id}</td>
            <td>${user.name}</td>
            <td><span class="badge badge-${roleBadge}">${user.role}</span></td>
            <td>${user.email}</td>
            <td>
                <span class="badge badge-${statusBadge}" style="cursor: pointer;" 
                      onclick="toggleUserStatus('${user.user_id}')" 
                      title="Click to toggle status">
                    ${user.status}
                </span>
            </td>
            <td>${user.last_login || 'Never'}</td>
            <td style="display: flex; gap: 10px; align-items: center;">
                <span style="color: #3b82f6; cursor: pointer; font-size: 16px;" 
                      onclick="editUser('${user.user_id}')" 
                      title="Edit user">
                    ✏️
                </span>
                <span style="color: #ef4444; cursor: pointer; font-size: 18px;" 
                      onclick="deleteUser('${user.user_id}', '${escapeHtml(user.name)}')" 
                      title="Delete user">
                    🗑
                </span>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Escape HTML to prevent issues with quotes in names
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show add user modal
function showAddUserModal() {
    document.getElementById('modalTitle').textContent = 'Add New User';
    document.getElementById('userIdField').value = '';
    const modal = document.getElementById('addUserModal');
    modal.classList.add('show');
    document.getElementById('addUserForm').reset();
    
    // Show password fields for new user
    document.getElementById('passwordFields').style.display = 'block';
    document.getElementById('userPassword').required = true;
    document.getElementById('userPasswordConfirm').required = true;
}

// Edit user
function editUser(userId) {
    const user = usersData.find(u => u.user_id === userId);
    if (!user) return;
    
    document.getElementById('modalTitle').textContent = 'Edit User';
    document.getElementById('userIdField').value = user.user_id;
    document.getElementById('userName').value = user.name;
    document.getElementById('userEmail').value = user.email;
    document.getElementById('userRole').value = user.role;
    document.getElementById('userStatus').value = user.status;
    
    // Hide password fields for edit
    document.getElementById('passwordFields').style.display = 'none';
    document.getElementById('userPassword').required = false;
    document.getElementById('userPasswordConfirm').required = false;
    
    const modal = document.getElementById('addUserModal');
    modal.classList.add('show');
}

// Close add user modal
function closeAddUserModal() {
    const modal = document.getElementById('addUserModal');
    modal.classList.remove('show');
    document.getElementById('addUserForm').reset();
}

// Submit add user form
async function submitAddUser(event) {
    event.preventDefault();
    
    const userId = document.getElementById('userIdField').value;
    const isEdit = userId !== '';
    
    // Get form values
    const name = document.getElementById('userName').value.trim();
    const email = document.getElementById('userEmail').value.trim();
    const password = document.getElementById('userPassword').value;
    const passwordConfirm = document.getElementById('userPasswordConfirm').value;
    const role = document.getElementById('userRole').value;
    const status = document.getElementById('userStatus').value;
    
    // Validation
    if (!name || !email || !role) {
        showNotification('Please fill in all required fields', 'warning');
        return;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showNotification('Please enter a valid email address', 'warning');
        return;
    }
    
    // Password validation (only for new users)
    if (!isEdit) {
        if (password.length < 8) {
            showNotification('Password must be at least 8 characters long', 'warning');
            return;
        }
        
        if (password !== passwordConfirm) {
            showNotification('Passwords do not match', 'warning');
            return;
        }
    }
    
    // Check if email already exists (skip if editing same user)
    const emailExists = usersData.some(user => 
        user.email.toLowerCase() === email.toLowerCase() && user.user_id !== userId
    );
    if (emailExists) {
        showNotification('Email address already exists', 'warning');
        return;
    }
    
    try {
        // Prepare data for API
        const userData = {
            name: name,
            email: email,
            role: role,
            status: status
        };
        
        if (isEdit) {
            userData.user_id = userId;
        } else {
            userData.password = password;
        }
        
        // Call API
        const method = isEdit ? 'PUT' : 'POST';
        const response = await fetch('../shared/api/users.php', {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            body: JSON.stringify(userData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification(isEdit ? 'User updated successfully!' : 'User added successfully!');
            closeAddUserModal();
            loadUsers();
        } else {
            showNotification(result.message || 'Failed to save user', 'error');
        }
    } catch (error) {
        console.error('Error saving user:', error);
        showNotification('Failed to save user. Please try again.', 'error');
    }
}

// Delete user
async function deleteUser(userId, userName) {
    if (!confirm(`Are you sure you want to delete user "${userName}"?\n\nThis action cannot be undone.`)) {
        return;
    }
    
    try {
        const response = await fetch('../shared/api/users.php', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            body: JSON.stringify({ user_id: userId })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('User deleted successfully');
            loadUsers();
        } else {
            showNotification(result.message || 'Failed to delete user', 'error');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showNotification('Failed to delete user. Please try again.', 'error');
    }
}

// Toggle user status
async function toggleUserStatus(userId) {
    const user = usersData.find(u => u.user_id === userId);
    if (!user) return;
    
    const newStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    
    try {
        const response = await fetch('../shared/api/users.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            body: JSON.stringify({ 
                user_id: userId, 
                status: newStatus 
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification(`User status updated to ${newStatus}`);
            loadUsers();
        } else {
            showNotification(result.message || 'Failed to update status', 'error');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        showNotification('Failed to update status. Please try again.', 'error');
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadUsers();
    
    // Close modal when clicking outside
    const modal = document.getElementById('addUserModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeAddUserModal();
            }
        });
    }
});
