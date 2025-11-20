<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

// GET - Fetch all bills or single bill
if ($method === 'GET') {
    $action = $_GET['action'] ?? '';
    
    // Get customer bills (no authentication required for customer portal)
    if ($action === 'customer_bills') {
        $customerId = $_GET['customer_id'] ?? '';
        
        if (empty($customerId)) {
            sendResponse(false, null, 'Customer ID is required');
        }
        
        try {
            // Get all bills for customer with payment_status
            $stmt = $conn->prepare("
                SELECT 
                    bill_id,
                    created_at as bill_date,
                    billing_month as billing_period,
                    previous_reading,
                    present_reading as current_reading,
                    consumption,
                    amount,
                    due_date,
                    status,
                    COALESCE(payment_status, 'None') as payment_status
                FROM billing 
                WHERE customer_id = ?
                ORDER BY created_at DESC
            ");
            $stmt->bind_param("s", $customerId);
            $stmt->execute();
            $result = $stmt->get_result();
            
            $bills = [];
            $totalOutstanding = 0;
            $overdueCount = 0;
            
            while ($row = $result->fetch_assoc()) {
                $billStatus = strtoupper($row['status']);
                
                // Use new rate structure: ₱175 minimum + ₱25 per m³
                $minimumCharge = 175;
                $ratePerCubic = 25.00;
                
                $bill = [
                    'bill_id' => $row['bill_id'],
                    'bill_date' => $row['bill_date'],
                    'billing_period' => $row['billing_period'],
                    'previous_reading' => floatval($row['previous_reading']),
                    'current_reading' => floatval($row['current_reading']),
                    'consumption' => floatval($row['consumption']),
                    'amount' => floatval($row['amount']),
                    'due_date' => $row['due_date'],
                    'status' => $billStatus,
                    'payment_status' => $row['payment_status'],
                    'rate_per_cubic' => $ratePerCubic,
                    'minimum_charge' => $minimumCharge
                ];
                
                $bills[] = $bill;
                
                // Calculate summary
                if ($billStatus === 'PENDING' || $billStatus === 'OVERDUE') {
                    $totalOutstanding += floatval($row['amount']);
                }
                if ($billStatus === 'OVERDUE') {
                    $overdueCount++;
                }
            }
            
            $summary = [
                'total_outstanding' => $totalOutstanding,
                'overdue_count' => $overdueCount,
                'total_count' => count($bills)
            ];
            
            sendResponse(true, [
                'bills' => $bills,
                'summary' => $summary
            ], '');
            
        } catch (Exception $e) {
            sendResponse(false, null, 'Error loading bills: ' . $e->getMessage());
        }
    }
    // Admin/Staff bill queries (requires authentication)
    else if (isset($_GET['id'])) {
        validateSession();
        $id = $_GET['id'];
        $stmt = $conn->prepare("SELECT b.*, c.name as customer_name FROM billing b JOIN customers c ON b.customer_id = c.customer_id WHERE b.bill_id = ?");
        $stmt->bind_param("s", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        $bill = $result->fetch_assoc();
        sendResponse(true, $bill);
    } else {
        validateSession();
        $stmt = $conn->prepare("SELECT b.*, c.name as customer_name FROM billing b JOIN customers c ON b.customer_id = c.customer_id ORDER BY b.created_at DESC");
        $stmt->execute();
        $result = $stmt->get_result();
        $bills = $result->fetch_all(MYSQLI_ASSOC);
        sendResponse(true, $bills);
    }
}

// POST - Create new bill
if ($method === 'POST') {
    checkRole(['Administrator', 'Staff']);
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $customerId = $data['customer_id'] ?? '';
    $billingMonth = $data['billing_month'] ?? '';
    $presentReading = $data['present_reading'] ?? 0;
    $previousReading = $data['previous_reading'] ?? 0;
    $consumption = $presentReading - $previousReading;
    $amount = $data['amount'] ?? 0;
    $dueDate = $data['due_date'] ?? '';
    
    if (empty($customerId) || empty($billingMonth) || $amount <= 0) {
        sendResponse(false, null, 'Invalid bill data');
    }
    
    // Generate bill ID
    $result = $conn->query("SELECT bill_id FROM billing ORDER BY bill_id DESC LIMIT 1");
    $lastId = $result->fetch_assoc();
    $newIdNum = $lastId ? intval(substr($lastId['bill_id'], 2)) + 1 : 1;
    $billId = 'BL' . str_pad($newIdNum, 3, '0', STR_PAD_LEFT);
    
    $stmt = $conn->prepare("INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')");
    $stmt->bind_param("sssdddds", $billId, $customerId, $billingMonth, $presentReading, $previousReading, $consumption, $amount, $dueDate);
    
    if ($stmt->execute()) {
        sendResponse(true, ['bill_id' => $billId], 'Bill created successfully');
    } else {
        sendResponse(false, null, 'Failed to create bill');
    }
}

// PUT - Update bill status
if ($method === 'PUT') {
    checkRole(['Administrator', 'Staff', 'Collector']);
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $billId = $data['bill_id'] ?? '';
    $status = $data['status'] ?? '';
    
    if (empty($billId) || empty($status)) {
        sendResponse(false, null, 'Bill ID and status are required');
    }
    
    $stmt = $conn->prepare("UPDATE billing SET status = ? WHERE bill_id = ?");
    $stmt->bind_param("ss", $status, $billId);
    
    if ($stmt->execute()) {
        sendResponse(true, null, 'Bill updated successfully');
    } else {
        sendResponse(false, null, 'Failed to update bill');
    }
}

sendResponse(false, null, 'Invalid request');
?>
