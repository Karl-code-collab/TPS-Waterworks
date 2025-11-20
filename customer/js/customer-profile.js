// Check customer authentication
checkCustomerAuth();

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
    loadProfileData(customer.customer_id);
}

async function loadProfileData(customerId) {
    try {
        const response = await fetch(`../shared/api/customers.php?action=profile&customer_id=${customerId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            displayProfile(data.data);
        } else {
            console.error('Failed to load profile:', data.message);
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

function displayProfile(profile) {
    document.getElementById('profileAccountNumber').textContent = profile.account_number;
    document.getElementById('profileName').textContent = profile.name;
    document.getElementById('profileAddress').textContent = profile.address;
    document.getElementById('profileContact').textContent = profile.contact_number;
    document.getElementById('profileEmail').textContent = profile.email || 'Not provided';
    document.getElementById('profileStatus').innerHTML = `<span class="badge badge-${profile.status.toLowerCase()}">${profile.status}</span>`;
    document.getElementById('profileMemberSince').textContent = formatDate(profile.created_at);
    
    // Meter information
    if (profile.meter) {
        document.getElementById('meterNumber').textContent = profile.meter.number;
        document.getElementById('meterType').textContent = profile.meter.type;
        document.getElementById('installationDate').textContent = formatDate(profile.meter.installation_date);
        document.getElementById('lastReading').textContent = `${profile.meter.last_reading} m³`;
        document.getElementById('lastReadingDate').textContent = formatDate(profile.meter.last_reading_date);
    }
}

function toggleEditMode() {
    const modal = document.getElementById('editProfileModal');
    
    // Populate form with current data
    document.getElementById('editName').value = document.getElementById('profileName').textContent;
    document.getElementById('editAddress').value = document.getElementById('profileAddress').textContent;
    document.getElementById('editContact').value = document.getElementById('profileContact').textContent;
    document.getElementById('editEmail').value = document.getElementById('profileEmail').textContent !== 'Not provided' ? document.getElementById('profileEmail').textContent : '';
    
    modal.classList.add('show');
}

function closeEditProfileModal() {
    const modal = document.getElementById('editProfileModal');
    modal.classList.remove('show');
    document.getElementById('editProfileForm').reset();
}

async function saveProfile() {
    const name = document.getElementById('editName').value;
    const address = document.getElementById('editAddress').value;
    const contact = document.getElementById('editContact').value;
    const email = document.getElementById('editEmail').value;
    
    if (!name || !address) {
        alert('Name and address are required!');
        return;
    }
    
    try {
        const session = sessionStorage.getItem('customerSession');
        const customer = JSON.parse(session);
        
        const response = await fetch('../shared/api/customers.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'update_profile',
                customer_id: customer.customer_id,
                name: name,
                address: address,
                contact: contact,
                email: email
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Profile updated successfully!');
            closeEditProfileModal();
            
            // Update session with new name
            customer.name = name;
            sessionStorage.setItem('customerSession', JSON.stringify(customer));
            
            // Reload profile data
            loadProfileData(customer.customer_id);
        } else {
            alert(data.message || 'Failed to update profile');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        alert('An error occurred. Please try again.');
    }
}

// Change password form
document.getElementById('changePasswordForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (newPassword !== confirmPassword) {
        alert('New passwords do not match!');
        return;
    }
    
    if (newPassword.length < 8) {
        alert('Password must be at least 8 characters long!');
        return;
    }
    
    try {
        const session = sessionStorage.getItem('customerSession');
        const customer = JSON.parse(session);
        
        const response = await fetch('../shared/api/customers.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'change_password',
                customer_id: customer.customer_id,
                current_password: currentPassword,
                new_password: newPassword
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showSuccessModal('Password changed successfully!');
            document.getElementById('changePasswordForm').reset();
        } else {
            alert(data.message || 'Failed to change password');
        }
    } catch (error) {
        console.error('Error changing password:', error);
        alert('An error occurred. Please try again.');
    }
});

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'long',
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

// Success modal popup
function showSuccessModal(message) {
    const modal = document.getElementById('successModal');
    const messageElement = document.getElementById('successMessage');
    
    if (modal && messageElement) {
        messageElement.textContent = message;
        modal.classList.add('show');
    }
}

function closeSuccessModal() {
    const modal = document.getElementById('successModal');
    if (modal) {
        modal.classList.remove('show');
    }
}
