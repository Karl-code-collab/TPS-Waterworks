<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
validateSession();

// GET - Fetch all users
if ($method === 'GET') {
    checkRole(['Administrator']);
    
    $stmt = $conn->prepare("SELECT user_id, name, email, role, status, last_login FROM users ORDER BY created_at DESC");
    $stmt->execute();
    $result = $stmt->get_result();
    $users = $result->fetch_all(MYSQLI_ASSOC);
    sendResponse(true, $users);
}

// POST - Create new user
if ($method === 'POST') {
    checkRole(['Administrator']);
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $name = $data['name'] ?? '';
    $email = $data['email'] ?? '';
    $password = $data['password'] ?? 'password123';
    $role = $data['role'] ?? '';
    
    if (empty($name) || empty($email) || empty($role)) {
        sendResponse(false, null, 'Name, email, and role are required');
    }
    
    // Generate user ID
    $result = $conn->query("SELECT user_id FROM users ORDER BY user_id DESC LIMIT 1");
    $lastId = $result->fetch_assoc();
    $newIdNum = $lastId ? intval(substr($lastId['user_id'], 3)) + 1 : 1;
    $userId = 'USR' . str_pad($newIdNum, 3, '0', STR_PAD_LEFT);
    
    // Hash password (for demo, using simple hash)
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    $stmt = $conn->prepare("INSERT INTO users (user_id, name, email, password, role, status) VALUES (?, ?, ?, ?, ?, 'Active')");
    $stmt->bind_param("sssss", $userId, $name, $email, $hashedPassword, $role);
    
    if ($stmt->execute()) {
        sendResponse(true, ['user_id' => $userId], 'User created successfully');
    } else {
        sendResponse(false, null, 'Failed to create user');
    }
}

// PUT - Update user
if ($method === 'PUT') {
    checkRole(['Administrator']);
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $userId = $data['user_id'] ?? '';
    
    if (empty($userId)) {
        sendResponse(false, null, 'User ID is required');
    }
    
    // Build update query dynamically based on provided fields
    $updates = [];
    $params = [];
    $types = '';
    
    if (isset($data['name']) && !empty($data['name'])) {
        $updates[] = "name = ?";
        $params[] = $data['name'];
        $types .= 's';
    }
    
    if (isset($data['email']) && !empty($data['email'])) {
        $updates[] = "email = ?";
        $params[] = $data['email'];
        $types .= 's';
    }
    
    if (isset($data['role']) && !empty($data['role'])) {
        $updates[] = "role = ?";
        $params[] = $data['role'];
        $types .= 's';
    }
    
    if (isset($data['status']) && !empty($data['status'])) {
        $updates[] = "status = ?";
        $params[] = $data['status'];
        $types .= 's';
    }
    
    if (empty($updates)) {
        sendResponse(false, null, 'No fields to update');
    }
    
    $params[] = $userId;
    $types .= 's';
    
    $sql = "UPDATE users SET " . implode(', ', $updates) . " WHERE user_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param($types, ...$params);
    
    if ($stmt->execute()) {
        sendResponse(true, null, 'User updated successfully');
    } else {
        sendResponse(false, null, 'Failed to update user');
    }
}

// DELETE - Delete user
if ($method === 'DELETE') {
    checkRole(['Administrator']);
    
    $data = json_decode(file_get_contents('php://input'), true);
    $userId = $data['user_id'] ?? '';
    
    if (empty($userId)) {
        sendResponse(false, null, 'User ID is required');
    }
    
    $stmt = $conn->prepare("DELETE FROM users WHERE user_id = ?");
    $stmt->bind_param("s", $userId);
    
    if ($stmt->execute()) {
        sendResponse(true, null, 'User deleted successfully');
    } else {
        sendResponse(false, null, 'Failed to delete user');
    }
}

sendResponse(false, null, 'Invalid request');
?>
