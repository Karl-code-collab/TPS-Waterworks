<?php
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

$input = json_decode(file_get_contents('php://input'), true);
$action = isset($input['action']) ? $input['action'] : '';

switch ($action) {
    case 'login':
        staffLogin($input);
        break;
    case 'logout':
        staffLogout();
        break;
    case 'checkAuth':
        checkAuth();
        break;
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action']);
        break;
}

function staffLogin($data) {
    global $conn;
    
    $username = $data['username'];
    $password = $data['password'];
    $requestedRole = isset($data['role']) ? $data['role'] : null;
    
    try {
        $stmt = $conn->prepare("SELECT * FROM staff WHERE username = ? AND status = 'active'");
        $stmt->bind_param("s", $username);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            echo json_encode(['success' => false, 'message' => 'Invalid username or password']);
            return;
        }
        
        $staff = $result->fetch_assoc();
        
        // Verify password
        if (!password_verify($password, $staff['password'])) {
            echo json_encode(['success' => false, 'message' => 'Invalid username or password']);
            return;
        }
        
        // Check if role matches (if specified)
        if ($requestedRole && $staff['role'] !== $requestedRole) {
            echo json_encode(['success' => false, 'message' => 'Invalid role for this user']);
            return;
        }
        
        // Create session
        $_SESSION['staff_id'] = $staff['staff_id'];
        $_SESSION['username'] = $staff['username'];
        $_SESSION['role'] = $staff['role'];
        
        // Return staff data (without password)
        unset($staff['password']);
        
        echo json_encode([
            'success' => true,
            'message' => 'Login successful',
            'data' => [
                'staff_id' => $staff['staff_id'],
                'username' => $staff['username'],
                'name' => $staff['first_name'] . ' ' . $staff['last_name'],
                'first_name' => $staff['first_name'],
                'last_name' => $staff['last_name'],
                'email' => $staff['email'],
                'role' => $staff['role']
            ]
        ]);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => 'Login failed: ' . $e->getMessage()]);
    }
}

function staffLogout() {
    session_destroy();
    echo json_encode(['success' => true, 'message' => 'Logged out successfully']);
}

function checkAuth() {
    if (isset($_SESSION['staff_id'])) {
        echo json_encode([
            'success' => true,
            'authenticated' => true,
            'data' => [
                'staff_id' => $_SESSION['staff_id'],
                'username' => $_SESSION['username'],
                'role' => $_SESSION['role']
            ]
        ]);
    } else {
        echo json_encode(['success' => true, 'authenticated' => false]);
    }
}
?>
