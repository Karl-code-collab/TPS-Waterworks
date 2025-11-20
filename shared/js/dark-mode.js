// Dark Mode Toggle Functionality

// Check for saved dark mode preference or default to light mode
const currentTheme = localStorage.getItem('theme') || 'light';
if (currentTheme === 'dark') {
    document.body.classList.add('dark-mode');
}

// Toggle dark mode
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    
    // Save preference to localStorage
    const theme = document.body.classList.contains('dark-mode') ? 'dark' : 'light';
    localStorage.setItem('theme', theme);
    
    // Update toggle icon
    updateToggleIcon();
}

// Update toggle icon based on current theme
function updateToggleIcon() {
    const toggleBtn = document.getElementById('darkModeToggle');
    if (toggleBtn) {
        if (document.body.classList.contains('dark-mode')) {
            toggleBtn.innerHTML = '☀️'; // Sun icon for light mode
        } else {
            toggleBtn.innerHTML = '🌙'; // Moon icon for dark mode
        }
    }
}

// Initialize toggle icon on page load
document.addEventListener('DOMContentLoaded', function() {
    updateToggleIcon();
});
