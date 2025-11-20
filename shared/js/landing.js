// Landing Page JavaScript

// Clear error on page load
window.addEventListener('DOMContentLoaded', function() {
    const errorDiv = document.getElementById('loginError');
    if (errorDiv) {
        errorDiv.style.display = 'none';
        errorDiv.textContent = '';
    }
});

// Open login modal
function openLoginModal() {
    const modal = document.getElementById('loginModal');
    modal.classList.add('show');
}

// Close login modal
function closeLoginModal() {
    const modal = document.getElementById('loginModal');
    modal.classList.remove('show');
    
    // Clear error message
    const errorDiv = document.getElementById('loginError');
    if (errorDiv) {
        errorDiv.style.display = 'none';
        errorDiv.textContent = '';
    }
    
    // Reset form
    const form = document.getElementById('unifiedLoginForm');
    if (form) {
        form.reset();
    }
}

// Handle unified login
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('unifiedLoginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('loginUsername').value.trim();
            const password = document.getElementById('loginPassword').value;
            const submitBtn = loginForm.querySelector('.btn-submit');
            const errorDiv = document.getElementById('loginError');
            
            // Clear previous errors
            errorDiv.style.display = 'none';
            errorDiv.textContent = '';
            
            // Disable submit button and show loading
            submitBtn.disabled = true;
            submitBtn.textContent = 'Signing in...';
            submitBtn.style.opacity = '0.7';
            
            try {
                console.log('Attempting login with:', username);
                
                const response = await fetch('shared/api/auth.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        action: 'unified_login',
                        username: username,
                        password: password
                    })
                });
                
                console.log('Response status:', response.status);
                console.log('Response headers:', response.headers);
                
                // Check if response is ok
                if (!response.ok) {
                    throw new Error(`Server error: ${response.status}`);
                }
                
                const contentType = response.headers.get('content-type');
                console.log('Content-Type:', contentType);
                
                if (!contentType || !contentType.includes('application/json')) {
                    const text = await response.text();
                    console.error('Non-JSON response:', text);
                    throw new Error('Server returned invalid response. Please check server configuration.');
                }
                
                const result = await response.json();
                console.log('Login result:', result);
                console.log('Result success:', result.success);
                console.log('Result data:', result.data);
                
                if (result.success) {
                    // Store user data in localStorage
                    localStorage.setItem('user', JSON.stringify(result.data.user));
                    
                    // For customers, also store in sessionStorage with expected format
                    if (result.data.user.role === 'Customer') {
                        sessionStorage.setItem('customerSession', JSON.stringify({
                            customer_id: result.data.user.user_id,
                            name: result.data.user.name,
                            email: result.data.user.email,
                            account_number: result.data.user.user_id
                        }));
                    } else {
                        // For staff, store in sessionStorage
                        sessionStorage.setItem('staff', JSON.stringify({
                            staff_id: result.data.user.user_id,
                            name: result.data.user.name,
                            email: result.data.user.email,
                            role: result.data.user.role
                        }));
                    }
                    
                    // Show success message
                    submitBtn.textContent = '✓ Success!';
                    submitBtn.style.background = '#10b981';
                    
                    // Redirect based on role (case-insensitive)
                    setTimeout(() => {
                        const userRole = result.data.user.role.toLowerCase();
                        
                        if (userRole === 'customer') {
                            window.location.href = 'customer/dashboard.html';
                        } else if (userRole === 'staff') {
                            window.location.href = 'staff/dashboard.html';
                        } else if (userRole === 'collector') {
                            window.location.href = 'collector/dashboard.html';
                        } else if (userRole === 'admin' || userRole === 'administrator') {
                            // Administrator or other roles
                            window.location.href = 'admin/dashboard.html';
                        } else {
                            // Default to admin for unknown roles
                            window.location.href = 'admin/dashboard.html';
                        }
                    }, 500);
                } else {
                    // Show error in modal
                    errorDiv.textContent = result.message || 'Invalid credentials. Please try again.';
                    errorDiv.style.display = 'block';
                    
                    // Reset button
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Sign In';
                    submitBtn.style.opacity = '1';
                }
            } catch (error) {
                console.error('Login error:', error);
                errorDiv.innerHTML = '<strong>Error:</strong> ' + (error.message || 'An error occurred during login. Please try again.');
                errorDiv.style.display = 'block';
                
                // Reset button
                submitBtn.disabled = false;
                submitBtn.textContent = 'Sign In';
                submitBtn.style.opacity = '1';
            }
        });
    }
});

// Close modal when clicking outside
document.addEventListener('click', function(e) {
    const modal = document.getElementById('loginModal');
    if (e.target === modal) {
        closeLoginModal();
    }
});

// Close modal with ESC key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeLoginModal();
    }
});

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Navbar scroll effect
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
    } else {
        navbar.style.boxShadow = 'none';
    }
});

console.log('Landing page loaded successfully');
