<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

// GET - Fetch all notifications (requires authentication)
if ($method === 'GET') {
    $action = $_GET['action'] ?? '';
    
    // Customer notifications endpoint (no auth required, uses customer_id parameter)
    if ($action === 'customer_notifications') {
        $customerId = $_GET['customer_id'] ?? '';
        
        if (empty($customerId)) {
            sendResponse(false, null, 'Customer ID is required');
        }
        
        $stmt = $conn->prepare("
            SELECT notification_id, type, message, status, created_at, amount
            FROM notifications 
            WHERE customer_id = ?
            ORDER BY created_at DESC
        ");
        $stmt->bind_param("s", $customerId);
        $stmt->execute();
        $result = $stmt->get_result();
        $notifications = $result->fetch_all(MYSQLI_ASSOC);
        
        sendResponse(true, ['notifications' => $notifications]);
        exit;
    }
    
    // Admin notifications endpoint
    // TODO: Implement proper session-based authentication for admin
    // For now, commenting out session validation as admin uses localStorage
    // validateSession();
    
    // ONLY fetch payment verification notifications for admin (not customer bill reminders)
    $stmt = $conn->prepare("
        SELECT n.*, c.name as customer_name 
        FROM notifications n 
        JOIN customers c ON n.customer_id = c.customer_id 
        WHERE n.type = 'Payment Verification'
        ORDER BY n.created_at DESC
    ");
    $stmt->execute();
    $result = $stmt->get_result();
    $notifications = $result->fetch_all(MYSQLI_ASSOC);
    
    // Get stats (only for Payment Verification notifications)
    $statsStmt = $conn->query("
        SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
            SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as sent_today
        FROM notifications
        WHERE type = 'Payment Verification'
    ");
    $stats = $statsStmt->fetch_assoc();
    
    sendResponse(true, [
        'notifications' => $notifications,
        'stats' => $stats
    ]);
}

// POST - Create notification (no auth required for system-generated notifications)
if ($method === 'POST') {
    // Check if it's coming from the system (transactions.php) or from admin
    $data = json_decode(file_get_contents('php://input'), true);
    
    // If system_generated flag is not set, require admin authentication
    if (!isset($data['system_generated']) || !$data['system_generated']) {
        checkRole(['Administrator', 'Staff']);
    }
    
    $customerId = $data['customer_id'] ?? '';
    $type = $data['type'] ?? '';
    $message = $data['message'] ?? '';
    $amount = $data['amount'] ?? null;
    
    if (empty($customerId) || empty($type) || empty($message)) {
        sendResponse(false, null, 'Invalid notification data');
    }
    
    $stmt = $conn->prepare("INSERT INTO notifications (customer_id, type, message, amount, status) VALUES (?, ?, ?, ?, 'Pending')");
    $stmt->bind_param("sssd", $customerId, $type, $message, $amount);
    
    if ($stmt->execute()) {
        sendResponse(true, ['notification_id' => $conn->insert_id], 'Notification sent successfully');
    } else {
        sendResponse(false, null, 'Failed to send notification');
    }
}

// PUT - Update notification status (Payment Approval/Rejection)
if ($method === 'PUT') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $notificationId = $data['notification_id'] ?? '';
    $status = $data['status'] ?? '';
    $reason = $data['reason'] ?? '';
    
    if (empty($notificationId) || empty($status)) {
        sendResponse(false, null, 'Notification ID and status are required');
    }
    
    // Get notification details to find customer and message info
    $notifStmt = $conn->prepare("SELECT message, customer_id, amount FROM notifications WHERE notification_id = ?");
    $notifStmt->bind_param("i", $notificationId);
    $notifStmt->execute();
    $notifResult = $notifStmt->get_result();
    $notification = $notifResult->fetch_assoc();
    $notifStmt->close();
    
    if (!$notification) {
        sendResponse(false, null, 'Notification not found');
    }
    
    // Extract bill ID and transaction ID from message
    preg_match('/Bill ID: (\w+)/', $notification['message'], $billMatches);
    preg_match('/Transaction ID: (\w+)/', $notification['message'], $txnMatches);
    
    // Try alternate pattern for "reference"
    if (!isset($billMatches[1])) {
        preg_match('/Reference: (\w+)/', $notification['message'], $billMatches);
    }
    
    $bill_id = $billMatches[1] ?? '';
    $transaction_id = $txnMatches[1] ?? '';
    
    // If no transaction ID in message, try to find it by bill reference and customer
    if (empty($transaction_id) && !empty($bill_id)) {
        $txnLookup = $conn->prepare("SELECT transaction_id FROM transactions WHERE reference = ? AND customer_id = ? AND payment_status = 'Pending' ORDER BY date_time DESC LIMIT 1");
        $txnLookup->bind_param("ss", $bill_id, $notification['customer_id']);
        $txnLookup->execute();
        $txnResult = $txnLookup->get_result();
        if ($txnRow = $txnResult->fetch_assoc()) {
            $transaction_id = $txnRow['transaction_id'];
        }
        $txnLookup->close();
    }
    
    if (empty($bill_id) || empty($transaction_id)) {
        sendResponse(false, null, 'Could not extract bill ID or transaction ID from notification');
    }
    
    // Update notification status
    $stmt = $conn->prepare("UPDATE notifications SET status = ? WHERE notification_id = ?");
    $stmt->bind_param("si", $status, $notificationId);
    
    if (!$stmt->execute()) {
        sendResponse(false, null, 'Failed to update notification');
    }
    $stmt->close();
    
    // APPROVE PAYMENT (status = 'Completed')
    if ($status === 'Completed') {
        // Mark transaction as Verified
        $txnStmt = $conn->prepare("UPDATE transactions SET payment_status = 'Verified' WHERE transaction_id = ?");
        $txnStmt->bind_param("s", $transaction_id);
        $txnStmt->execute();
        $txnStmt->close();
        
        // Update bill status to Paid and set payment_status = 'Verified'
        $billStmt = $conn->prepare("UPDATE billing SET status = 'Paid', payment_status = 'Verified', paid_date = NOW() WHERE bill_id = ?");
        $billStmt->bind_param("s", $bill_id);
        $billStmt->execute();
        $billStmt->close();
        
        // Create approval notification for customer
        $approveMsg = "Your payment for Bill ID: {$bill_id} has been approved and verified. Thank you!";
        $approveStmt = $conn->prepare("INSERT INTO notifications (customer_id, type, message, amount, status, created_at) VALUES (?, 'System', ?, ?, 'Pending', NOW())");
        $approveStmt->bind_param("ssd", $notification['customer_id'], $approveMsg, $notification['amount']);
        $approveStmt->execute();
        $approveStmt->close();
        
        sendResponse(true, null, 'Payment approved successfully');
    }
    // REJECT PAYMENT (status = 'Sent')
    else if ($status === 'Sent') {
        if (empty($reason)) {
            sendResponse(false, null, 'Rejection reason is required');
        }
        
        // Get transaction details to check payment method
        $txnDataStmt = $conn->prepare("SELECT amount, method FROM transactions WHERE transaction_id = ?");
        $txnDataStmt->bind_param("s", $transaction_id);
        $txnDataStmt->execute();
        $txnDataResult = $txnDataStmt->get_result();
        $txnData = $txnDataResult->fetch_assoc();
        $txnDataStmt->close();
        
        // Mark transaction as Rejected
        $txnStmt = $conn->prepare("UPDATE transactions SET payment_status = 'Rejected' WHERE transaction_id = ?");
        $txnStmt->bind_param("s", $transaction_id);
        $txnStmt->execute();
        $txnStmt->close();
        
        // Update bill status - set payment_status to 'Rejected' and status to Pending for customer to retry
        $billStmt = $conn->prepare("UPDATE billing SET status = 'Pending', payment_status = 'Rejected' WHERE bill_id = ?");
        $billStmt->bind_param("s", $bill_id);
        $billStmt->execute();
        $billStmt->close();
        
        // Reverse customer balance ONLY for cash payments
        if ($txnData && $txnData['method'] === 'Cash') {
            $reverseStmt = $conn->prepare("UPDATE customers SET balance = balance + ? WHERE customer_id = ?");
            $reverseStmt->bind_param("ds", $txnData['amount'], $notification['customer_id']);
            $reverseStmt->execute();
            $reverseStmt->close();
        }
        
        // Create rejection notification for customer
        $rejectMsg = "Your payment for Bill ID: {$bill_id} was rejected. Reason: {$reason}. Please resubmit with correct payment details.";
        $rejectStmt = $conn->prepare("INSERT INTO notifications (customer_id, type, message, amount, status, created_at) VALUES (?, 'Overdue', ?, ?, 'Pending', NOW())");
        $rejectStmt->bind_param("ssd", $notification['customer_id'], $rejectMsg, $notification['amount']);
        $rejectStmt->execute();
        $rejectStmt->close();
        
        sendResponse(true, null, 'Payment rejected successfully');
    }
    else {
        sendResponse(true, null, 'Notification updated successfully');
    }
}

sendResponse(false, null, 'Invalid request');
?>
