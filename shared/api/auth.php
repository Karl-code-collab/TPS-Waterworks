<?php
// Start output buffering to catch any unwanted output
ob_start();

require_once 'config.php';

// Clean any output before this point
ob_clean();

$method = $_SERVER['REQUEST_METHOD'];

// Handle JSON input
$rawInput = file_get_contents('php://input');
$inputData = json_decode($rawInput, true);

// Log for debugging (optional - remove in production)
if ($inputData === null && !empty($rawInput)) {
    error_log("JSON decode error: " . json_last_error_msg());
}

// Unified Login - handles both staff and customer login
if ($method === 'POST' && isset($inputData['action']) && $inputData['action'] === 'unified_login') {
    $username = isset($inputData['username']) ? trim($inputData['username']) : '';
    $password = isset($inputData['password']) ? $inputData['password'] : '';
    
    if (empty($username) || empty($password)) {
        sendResponse(false, null, 'Username and password are required');
    }
    
    $user = null;
    $userType = null;
    
    try {
        // Check if it's an email (staff/admin) or customer ID
        if (filter_var($username, FILTER_VALIDATE_EMAIL)) {
            // Try staff table first (new staff system)
            $stmt = $conn->prepare("SELECT staff_id as user_id, CONCAT(first_name, ' ', last_name) as name, email, password, role, status FROM staff WHERE email = ? AND status = 'active'");
            if (!$stmt) {
                error_log("Prepare failed: " . $conn->error);
                sendResponse(false, null, 'Database error occurred');
            }
            
            $stmt->bind_param("s", $username);
            $stmt->execute();
            $result = $stmt->get_result();
            
            if ($result->num_rows > 0) {
                $user = $result->fetch_assoc();
                $userType = 'staff';
            } else {
                // Try legacy users table
                $stmt = $conn->prepare("SELECT user_id, name, email, password, role, status FROM users WHERE email = ?");
                if (!$stmt) {
                    error_log("Prepare failed: " . $conn->error);
                    sendResponse(false, null, 'Database error occurred');
                }
                
                $stmt->bind_param("s", $username);
                $stmt->execute();
                $result = $stmt->get_result();
                
                if ($result->num_rows > 0) {
                    $user = $result->fetch_assoc();
                    $userType = 'staff';
                } else {
                    // Try customer email
                    $stmt = $conn->prepare("SELECT customer_id, name, email, password, status, 'Customer' as role FROM customers WHERE email = ?");
                    if (!$stmt) {
                        error_log("Prepare failed: " . $conn->error);
                        sendResponse(false, null, 'Database error occurred');
                    }
                    
                    $stmt->bind_param("s", $username);
                    $stmt->execute();
                    $result = $stmt->get_result();
                    
                    if ($result->num_rows > 0) {
                        $user = $result->fetch_assoc();
                        $user['user_id'] = $user['customer_id'];
                        $userType = 'customer';
                    }
                }
            }
        } else {
            // Assume it's a customer ID
            $stmt = $conn->prepare("SELECT customer_id, name, email, password, status, 'Customer' as role FROM customers WHERE customer_id = ?");
            if (!$stmt) {
                error_log("Prepare failed: " . $conn->error);
                sendResponse(false, null, 'Database error occurred');
            }
            
            $stmt->bind_param("s", $username);
            $stmt->execute();
            $result = $stmt->get_result();
            
            if ($result->num_rows > 0) {
                $user = $result->fetch_assoc();
                $user['user_id'] = $user['customer_id'];
                $userType = 'customer';
            }
        }
        
        if (!$user) {
            sendResponse(false, null, 'Invalid credentials. Please check your email/ID and password.');
        }
        
        if ($user['status'] !== 'Active' && $user['status'] !== 'active') {
            sendResponse(false, null, 'Your account is inactive or suspended. Please contact support.');
        }
        
        // Verify password
        if (!password_verify($password, $user['password'])) {
            sendResponse(false, null, 'Invalid credentials. Please check your email/ID and password.');
        }
        
        // Update last login
        if ($userType === 'staff') {
            // Try staff table first
            $updateStmt = $conn->prepare("UPDATE staff SET updated_at = NOW() WHERE staff_id = ?");
            if (!$updateStmt) {
                // Fallback to users table
                $updateStmt = $conn->prepare("UPDATE users SET last_login = NOW() WHERE user_id = ?");
            }
            if ($updateStmt) {
                $updateStmt->bind_param("s", $user['user_id']);
                $updateStmt->execute();
            }
        } else {
            $updateStmt = $conn->prepare("UPDATE customers SET updated_at = NOW() WHERE customer_id = ?");
            if ($updateStmt) {
                $updateStmt->bind_param("s", $user['user_id']);
                $updateStmt->execute();
            }
        }
        
        // Set session
        $_SESSION['user_id'] = $user['user_id'];
        $_SESSION['name'] = $user['name'];
        $_SESSION['email'] = isset($user['email']) ? $user['email'] : '';
        $_SESSION['role'] = $user['role'];
        $_SESSION['user_type'] = $userType;
        
        sendResponse(true, [
            'user' => [
                'user_id' => $user['user_id'],
                'name' => $user['name'],
                'email' => isset($user['email']) ? $user['email'] : '',
                'role' => $user['role'],
                'user_type' => $userType
            ]
        ], 'Login successful');
        
    } catch (Exception $e) {
        error_log("Login exception: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred during login. Please try again.');
    }
}

if ($method === 'POST' && isset($_POST['action']) && $_POST['action'] === 'login') {
    $email = isset($_POST['email']) ? trim($_POST['email']) : '';
    $password = isset($_POST['password']) ? $_POST['password'] : '';
    
    if (empty($email) || empty($password)) {
        sendResponse(false, null, 'Email and password are required');
    }
    
    try {
        $stmt = $conn->prepare("SELECT user_id, name, email, password, role, status FROM users WHERE email = ?");
        if (!$stmt) {
            sendResponse(false, null, 'Database error occurred');
        }
        
        $stmt->bind_param("s", $email);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            sendResponse(false, null, 'Invalid credentials');
        }
        
        $user = $result->fetch_assoc();
        
        if ($user['status'] !== 'Active') {
            sendResponse(false, null, 'Account is inactive');
        }
        
        // Verify password
        if (!password_verify($password, $user['password'])) {
            sendResponse(false, null, 'Invalid credentials');
        }
        
        // Update last login
        $updateStmt = $conn->prepare("UPDATE users SET last_login = NOW() WHERE user_id = ?");
        if ($updateStmt) {
            $updateStmt->bind_param("s", $user['user_id']);
            $updateStmt->execute();
        }
        
        // Set session
        $_SESSION['user_id'] = $user['user_id'];
        $_SESSION['name'] = $user['name'];
        $_SESSION['email'] = $user['email'];
        $_SESSION['role'] = $user['role'];
        
        sendResponse(true, [
            'user_id' => $user['user_id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'role' => $user['role']
        ], 'Login successful');
        
    } catch (Exception $e) {
        error_log("Login exception: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred during login. Please try again.');
    }
}

// Logout
if ($method === 'POST' && isset($inputData['action']) && $inputData['action'] === 'logout') {
    session_destroy();
    sendResponse(true, null, 'Logout successful');
}

// Legacy logout (for backward compatibility)
if ($method === 'POST' && isset($_POST['action']) && $_POST['action'] === 'logout') {
    session_destroy();
    sendResponse(true, null, 'Logout successful');
}

// Get current user
if ($method === 'GET') {
    $session = validateSession();
    sendResponse(true, [
        'user_id' => $session['user_id'],
        'name' => $session['name'],
        'email' => isset($session['email']) ? $session['email'] : '',
        'role' => $session['role']
    ]);
}

sendResponse(false, null, 'Invalid request');

// End output buffering and send
ob_end_flush();
?>
