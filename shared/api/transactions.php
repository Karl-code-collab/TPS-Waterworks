<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

// GET - Fetch all transactions or dashboard stats
if ($method === 'GET') {
    if (isset($_GET['stats']) && $_GET['stats'] === 'dashboard') {
        // Dashboard statistics - no auth required for now
        try {
            $stats = [];
            
            // Total Revenue (sum of all paid bills)
            $stmt = $conn->query("SELECT SUM(amount) as total FROM billing WHERE status = 'Paid'");
            $result = $stmt->fetch_assoc();
            $stats['total_revenue'] = floatval($result['total'] ?? 0);
            
            // Total Revenue last month for comparison
            $stmt = $conn->query("
                SELECT SUM(amount) as total FROM billing 
                WHERE status = 'Paid' 
                AND DATE_FORMAT(created_at, '%Y-%m') = DATE_FORMAT(DATE_SUB(CURRENT_DATE(), INTERVAL 1 MONTH), '%Y-%m')
            ");
            $result = $stmt->fetch_assoc();
            $stats['total_revenue_last_month'] = floatval($result['total'] ?? 0);
            
            // Active Customers
            $stmt = $conn->query("SELECT COUNT(*) as count FROM customers WHERE status = 'Active'");
            $result = $stmt->fetch_assoc();
            $stats['active_customers'] = intval($result['count'] ?? 0);
            
            // Active Customers last month for comparison
            $stmt = $conn->query("
                SELECT COUNT(*) as count FROM customers 
                WHERE status = 'Active' 
                AND created_at <= DATE_SUB(CURRENT_DATE(), INTERVAL 1 MONTH)
            ");
            $result = $stmt->fetch_assoc();
            $stats['active_customers_last_month'] = intval($result['count'] ?? 0);
            
            // Pending Bills
            $stmt = $conn->query("SELECT COUNT(*) as count FROM billing WHERE status = 'Pending' OR status = 'Overdue'");
            $result = $stmt->fetch_assoc();
            $stats['pending_bills'] = intval($result['count'] ?? 0);
            
            // Pending Bills last month for comparison
            $stmt = $conn->query("
                SELECT COUNT(*) as count FROM billing 
                WHERE (status = 'Pending' OR status = 'Overdue')
                AND DATE_FORMAT(created_at, '%Y-%m') = DATE_FORMAT(DATE_SUB(CURRENT_DATE(), INTERVAL 1 MONTH), '%Y-%m')
            ");
            $result = $stmt->fetch_assoc();
            $stats['pending_bills_last_month'] = intval($result['count'] ?? 0);
            
            // Total Water Usage this month
            $stmt = $conn->query("
                SELECT SUM(consumption) as total FROM billing 
                WHERE DATE_FORMAT(created_at, '%Y-%m') = DATE_FORMAT(CURRENT_DATE(), '%Y-%m')
            ");
            $result = $stmt->fetch_assoc();
            $stats['water_usage'] = floatval($result['total'] ?? 0);
            
            // Total Water Usage last month for comparison
            $stmt = $conn->query("
                SELECT SUM(consumption) as total FROM billing 
                WHERE DATE_FORMAT(created_at, '%Y-%m') = DATE_FORMAT(DATE_SUB(CURRENT_DATE(), INTERVAL 1 MONTH), '%Y-%m')
            ");
            $result = $stmt->fetch_assoc();
            $stats['water_usage_last_month'] = floatval($result['total'] ?? 0);
            
            // Monthly revenue analytics (last 6 months from billing table)
            $stmt = $conn->query("
                SELECT 
                    DATE_FORMAT(created_at, '%b') as month,
                    SUM(CASE WHEN status = 'Paid' THEN amount ELSE 0 END) as collections,
                    SUM(CASE WHEN status != 'Paid' THEN amount ELSE 0 END) as pending
                FROM billing 
                WHERE created_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
                GROUP BY DATE_FORMAT(created_at, '%Y-%m')
                ORDER BY created_at ASC
            ");
            $monthlyRevenue = $stmt->fetch_all(MYSQLI_ASSOC);
            
            // Monthly consumption (last 12 months from billing table)
            $stmt = $conn->query("
                SELECT 
                    DATE_FORMAT(created_at, '%b') as month,
                    SUM(consumption) as total_consumption
                FROM billing
                WHERE created_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 12 MONTH)
                GROUP BY DATE_FORMAT(created_at, '%Y-%m')
                ORDER BY created_at ASC
            ");
            $monthlyConsumption = $stmt->fetch_all(MYSQLI_ASSOC);
            
            // Recent transactions
            $stmt = $conn->query("
                SELECT t.*, c.name as customer_name 
                FROM transactions t 
                JOIN customers c ON t.customer_id = c.customer_id 
                ORDER BY t.date_time DESC 
                LIMIT 5
            ");
            $recentTransactions = $stmt->fetch_all(MYSQLI_ASSOC);
            
            sendResponse(true, [
                'stats' => $stats,
                'monthly_revenue' => $monthlyRevenue,
                'monthly_consumption' => $monthlyConsumption,
                'recent_transactions' => $recentTransactions
            ], '');
            
        } catch (Exception $e) {
            sendResponse(false, null, 'Error loading dashboard: ' . $e->getMessage());
        }
    } else {
        validateSession();
        // All transactions
        $stmt = $conn->prepare("
            SELECT t.*, c.name as customer_name 
            FROM transactions t 
            JOIN customers c ON t.customer_id = c.customer_id 
            ORDER BY t.date_time DESC
        ");
        $stmt->execute();
        $result = $stmt->get_result();
        $transactions = $result->fetch_all(MYSQLI_ASSOC);
        
        // Set default payment_status for old records that don't have it
        foreach ($transactions as &$transaction) {
            if (!isset($transaction['payment_status']) || $transaction['payment_status'] === null) {
                $transaction['payment_status'] = 'Verified';
            }
        }
        
        sendResponse(true, $transactions);
    }
}

// POST - Create new transaction
if ($method === 'POST') {
    // Allow customers to make payments too
    // checkRole(['Administrator', 'Staff', 'Collector']);
    
    // Check if it's a file upload (FormData) or JSON
    $isFileUpload = !empty($_FILES);
    
    if ($isFileUpload) {
        $customerId = $_POST['customer_id'] ?? '';
        $billId = $_POST['bill_id'] ?? '';
        $type = $_POST['type'] ?? '';
        $amount = $_POST['amount'] ?? 0;
        $paymentMethod = $_POST['method'] ?? '';
        $reference = $_POST['reference'] ?? '';
        $notes = $_POST['notes'] ?? '';
        
        $proofOfPayment = null;
        if (isset($_FILES['proof_of_payment']) && $_FILES['proof_of_payment']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = '../uploads/payment_proofs/';
            if (!file_exists($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }
            
            $fileExtension = strtolower(pathinfo($_FILES['proof_of_payment']['name'], PATHINFO_EXTENSION));
            $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
            
            if (in_array($fileExtension, $allowedExtensions)) {
                $fileName = uniqid('proof_') . '_' . time() . '.' . $fileExtension;
                $filePath = $uploadDir . $fileName;
                
                if (move_uploaded_file($_FILES['proof_of_payment']['tmp_name'], $filePath)) {
                    $proofOfPayment = 'uploads/payment_proofs/' . $fileName;
                }
            }
        }
    } else {
       
        $data = json_decode(file_get_contents('php://input'), true);
        
        $customerId = $data['customer_id'] ?? '';
        $billId = $data['bill_id'] ?? '';
        $type = $data['type'] ?? '';
        $amount = $data['amount'] ?? 0;
        $paymentMethod = $data['method'] ?? '';
        $reference = $data['reference'] ?? '';
        $proofOfPayment = null;
    }
    
    if (empty($customerId) || empty($type) || $amount == 0) {
        sendResponse(false, null, 'Invalid transaction data');
    }
    
    // Generate transaction ID
    $result = $conn->query("SELECT transaction_id FROM transactions ORDER BY transaction_id DESC LIMIT 1");
    $lastId = $result->fetch_assoc();
    $newIdNum = $lastId ? intval(substr($lastId['transaction_id'], 3)) + 1 : 1;
    $transactionId = 'TXN' . str_pad($newIdNum, 3, '0', STR_PAD_LEFT);
    
    $dateTime = date('Y-m-d H:i:s');
    
    // Check if proof_of_payment and payment_status columns exist
    $checkProofColumn = $conn->query("SHOW COLUMNS FROM transactions LIKE 'proof_of_payment'");
    $hasProofColumn = $checkProofColumn->num_rows > 0;
    
    $checkStatusColumn = $conn->query("SHOW COLUMNS FROM transactions LIKE 'payment_status'");
    $hasStatusColumn = $checkStatusColumn->num_rows > 0;
    
    // Set initial payment status - Pending if has proof, Verified if cash payment
    $paymentStatus = ($hasProofColumn && $proofOfPayment) ? 'Pending' : 'Verified';
    
    if ($hasProofColumn && $hasStatusColumn && $proofOfPayment) {
        $stmt = $conn->prepare("INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, proof_of_payment, payment_status, date_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("sssdsssss", $transactionId, $customerId, $type, $amount, $paymentMethod, $reference, $proofOfPayment, $paymentStatus, $dateTime);
    } else if ($hasStatusColumn) {
        $stmt = $conn->prepare("INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, date_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("sssdssss", $transactionId, $customerId, $type, $amount, $paymentMethod, $reference, $paymentStatus, $dateTime);
    } else if ($hasProofColumn && $proofOfPayment) {
        $stmt = $conn->prepare("INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, proof_of_payment, date_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("sssdssss", $transactionId, $customerId, $type, $amount, $paymentMethod, $reference, $proofOfPayment, $dateTime);
    } else {
        $stmt = $conn->prepare("INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, date_time) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("sssdsss", $transactionId, $customerId, $type, $amount, $paymentMethod, $reference, $dateTime);
    }
    
    if ($stmt->execute()) {
        // Update customer balance ONLY for cash payments (not GCash/Bank Transfer)
        if ($type === 'Payment' && $paymentMethod === 'Cash') {
            $updateStmt = $conn->prepare("UPDATE customers SET balance = balance - ? WHERE customer_id = ?");
            $updateStmt->bind_param("ds", $amount, $customerId);
            $updateStmt->execute();
        }
        
        // Update bill payment_status to 'For Verification' if bill_id is provided
        if ($type === 'Payment' && !empty($billId)) {
            // Check if payment_status column exists
            $checkPaymentStatus = $conn->query("SHOW COLUMNS FROM billing LIKE 'payment_status'");
            if ($checkPaymentStatus->num_rows > 0) {
                $billStmt = $conn->prepare("UPDATE billing SET payment_status = 'For Verification' WHERE bill_id = ?");
                $billStmt->bind_param("s", $billId);
                $billStmt->execute();
            }
            
            // Create notification for admin about new payment
            $customerStmt = $conn->prepare("SELECT name FROM customers WHERE customer_id = ?");
            $customerStmt->bind_param("s", $customerId);
            $customerStmt->execute();
            $customerResult = $customerStmt->get_result();
            $customerData = $customerResult->fetch_assoc();
            $customerName = $customerData['name'] ?? 'Unknown Customer';
            
            $notifMessage = "New payment received from {$customerName} - Bill ID: {$billId} - Amount: ₱" . number_format($amount, 2) . " via {$paymentMethod}. Transaction ID: {$transactionId}. Please verify payment proof.";
            $notifType = 'Payment Verification';
            $notifStatus = 'Pending';
            
            // Insert notification directly (bypass authentication for system notifications)
            $notifStmt = $conn->prepare("INSERT INTO notifications (customer_id, type, message, amount, status, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
            $notifStmt->bind_param("sssds", $customerId, $notifType, $notifMessage, $amount, $notifStatus);
            
            if (!$notifStmt->execute()) {
                // Log error but don't fail the transaction
                error_log("Failed to create notification: " . $notifStmt->error);
            }
        } elseif ($type === 'Billing') {
            $updateStmt = $conn->prepare("UPDATE customers SET balance = balance + ? WHERE customer_id = ?");
            $updateStmt->bind_param("ds", $amount, $customerId);
            $updateStmt->execute();
        }
        
        sendResponse(true, ['transaction_id' => $transactionId], 'Transaction recorded successfully');
    } else {
        sendResponse(false, null, 'Failed to record transaction');
    }
}

// PUT - Update transaction payment status (approve/reject)
if ($method === 'PUT') {
    // Local development bypass: if running on localhost, allow PUT without strict session role check
    $host = $_SERVER['HTTP_HOST'] ?? '';
    $remote = $_SERVER['REMOTE_ADDR'] ?? '';
    $isLocal = (stripos($host, 'localhost') !== false) || in_array($remote, ['127.0.0.1', '::1']);

    if ($isLocal) {
        error_log('PUT /transactions.php: running in local mode, bypassing strict auth checks');
    } else {
        $session = validateSession();
        // DEBUG: Log session and cookies for troubleshooting
        error_log('PUT /transactions.php session: ' . json_encode($session));
        error_log('PUT /transactions.php cookies: ' . json_encode($_COOKIE));
        // Relaxed permission check: allow if session indicates a staff or administrator
        $userRole = $_SESSION['role'] ?? null;
        $isStaffSession = isset($_SESSION['staff_id']) || ($userRole && in_array($userRole, ['Administrator', 'Staff', 'Collector']));
        if (!$isStaffSession) {
            // Still enforce permissions but return consistent message
            sendResponse(false, null, 'Insufficient permissions');
        }
    }

    $data = json_decode(file_get_contents('php://input'), true);
    
    $transactionId = $data['transaction_id'] ?? '';
    $paymentStatus = $data['payment_status'] ?? '';
    $rejectionReason = $data['rejection_reason'] ?? '';
    
    if (empty($transactionId) || empty($paymentStatus)) {
        sendResponse(false, null, 'Invalid update data');
    }
    
    if (!in_array($paymentStatus, ['Verified', 'Rejected'])) {
        sendResponse(false, null, 'Invalid payment status');
    }
    
    // Get transaction details
    $stmt = $conn->prepare("SELECT t.*, c.name as customer_name FROM transactions t JOIN customers c ON t.customer_id = c.customer_id WHERE t.transaction_id = ?");
    $stmt->bind_param("s", $transactionId);
    $stmt->execute();
    $result = $stmt->get_result();
    $transaction = $result->fetch_assoc();
    
    if (!$transaction) {
        sendResponse(false, null, 'Transaction not found');
    }
    
    // Update transaction payment status
    $updateStmt = $conn->prepare("UPDATE transactions SET payment_status = ? WHERE transaction_id = ?");
    $updateStmt->bind_param("ss", $paymentStatus, $transactionId);
    
    if (!$updateStmt->execute()) {
        sendResponse(false, null, 'Failed to update transaction status');
    }
    
    // Find associated bill (by searching for bill_id in reference or by amount/date matching)
    $billId = null;
    
    // Try to extract bill_id from reference
    if (preg_match('/BL\d+/', $transaction['reference'], $matches)) {
        $billId = $matches[0];
    }
    
    // If no bill_id in reference, try to find matching bill
    if (!$billId) {
        $billStmt = $conn->prepare("SELECT bill_id FROM billing WHERE customer_id = ? AND amount = ? AND (status = 'Pending' OR status = 'Overdue') ORDER BY created_at DESC LIMIT 1");
        $billStmt->bind_param("sd", $transaction['customer_id'], $transaction['amount']);
        $billStmt->execute();
        $billResult = $billStmt->get_result();
        $billData = $billResult->fetch_assoc();
        if ($billData) {
            $billId = $billData['bill_id'];
        }
    }
    
        if ($paymentStatus === 'Verified') {
        // APPROVED - Update bill to Paid and mark payment_status = 'Verified'
        if ($billId) {
            // Update both status and payment_status for consistent UI
            $billUpdateStmt = $conn->prepare("UPDATE billing SET status = 'Paid', payment_status = 'Verified', paid_date = NOW() WHERE bill_id = ?");
            $billUpdateStmt->bind_param("s", $billId);
            $billUpdateStmt->execute();
        }
        
        // Create success notification for customer
        $notifMessage = "Your payment of ₱" . number_format($transaction['amount'], 2) . " has been approved and verified. Transaction ID: {$transactionId}";
        $notifType = 'System';
        $notifStatus = 'Completed';
        
        $notifStmt = $conn->prepare("INSERT INTO notifications (customer_id, type, message, amount, status, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
        $notifStmt->bind_param("sssds", $transaction['customer_id'], $notifType, $notifMessage, $transaction['amount'], $notifStatus);
        $notifStmt->execute();
        
        sendResponse(true, null, 'Payment approved successfully');
        
    } else if ($paymentStatus === 'Rejected') {
        // REJECTED - Reset bill to Pending and mark payment_status = 'Rejected', reverse balance for cash payments
        if ($billId) {
            $billUpdateStmt = $conn->prepare("UPDATE billing SET status = 'Pending', payment_status = 'Rejected' WHERE bill_id = ?");
            $billUpdateStmt->bind_param("s", $billId);
            $billUpdateStmt->execute();
        }
        
        // Reverse balance ONLY for cash payments (GCash/Bank Transfer don't deduct balance)
        if ($transaction['method'] === 'Cash') {
            $reverseStmt = $conn->prepare("UPDATE customers SET balance = balance + ? WHERE customer_id = ?");
            $reverseStmt->bind_param("ds", $transaction['amount'], $transaction['customer_id']);
            $reverseStmt->execute();
        }
        
        // Create rejection notification for customer
        $notifMessage = "Your payment of ₱" . number_format($transaction['amount'], 2) . " has been rejected. Reason: {$rejectionReason}. Transaction ID: {$transactionId}. Please contact us or resubmit with correct details.";
        $notifType = 'System';
        $notifStatus = 'Sent';
        
        $notifStmt = $conn->prepare("INSERT INTO notifications (customer_id, type, message, amount, status, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
        $notifStmt->bind_param("sssds", $transaction['customer_id'], $notifType, $notifMessage, $transaction['amount'], $notifStatus);
        $notifStmt->execute();
        
        sendResponse(true, null, 'Payment rejected successfully');
    }
}

sendResponse(false, null, 'Invalid request');
?>
