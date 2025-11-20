<?php
// Database Configuration
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'tps_waterworks');

// Set timezone to Philippines
date_default_timezone_set('Asia/Manila');

// Create connection
$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// Check connection
if ($conn->connect_error) {
    die(json_encode(['success' => false, 'message' => 'Database connection failed: ' . $conn->connect_error]));
}

// Set charset
$conn->set_charset('utf8mb4');

// Set MySQL timezone to Philippines
$conn->query("SET time_zone = '+08:00'");

// Disable error display to prevent breaking JSON responses
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);

// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Start session
session_start();

// Helper function to send JSON response
function sendResponse($success, $data = null, $message = '') {
    echo json_encode([
        'success' => $success,
        'data' => $data,
        'message' => $message
    ]);
    exit();
}

// Helper function to validate session
function validateSession() {
    // Check for both staff and customer sessions
    if (!isset($_SESSION['user_id']) && !isset($_SESSION['staff_id']) && !isset($_SESSION['customer_id'])) {
        sendResponse(false, null, 'Unauthorized access');
    }
    return $_SESSION;
}

// Helper function to check user role
function checkRole($allowedRoles) {
    $session = validateSession();
    // Accept both staff and admin roles
    $userRole = $_SESSION['role'] ?? null;
    if (!$userRole && isset($_SESSION['staff_id'])) {
        $userRole = 'Staff';
    }
    // DEBUG: Log session and role for troubleshooting
    error_log('checkRole called: session=' . json_encode($session) . ' userRole=' . $userRole . ' allowedRoles=' . json_encode($allowedRoles));
    if (!$userRole || !in_array($userRole, $allowedRoles)) {
        error_log('checkRole failed: insufficient permissions');
        sendResponse(false, null, 'Insufficient permissions');
    }
}
?>
