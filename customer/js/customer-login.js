// Customer Login
document.getElementById('customerLoginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const accountNumber = document.getElementById('accountNumber').value;
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('errorMessage');
    
    try {
        const response = await fetch('../shared/api/auth.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'customer_login',
                account_number: accountNumber,
                password: password
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            sessionStorage.setItem('customerSession', JSON.stringify(data.customer));
            window.location.href = 'dashboard.html';
        } else {
            errorMessage.textContent = data.message || 'Invalid credentials';
            errorMessage.style.display = 'block';
        }
    } catch (error) {
        console.error('Login error:', error);
        errorMessage.textContent = 'An error occurred. Please try again.';
        errorMessage.style.display = 'block';
    }
});
