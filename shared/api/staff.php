<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

// Get request method
$method = $_SERVER['REQUEST_METHOD'];

// Get request data
$input = json_decode(file_get_contents('php://input'), true);

// Route based on action
$action = isset($input['action']) ? $input['action'] : (isset($_GET['action']) ? $_GET['action'] : '');

switch ($action) {
    case 'getDashboardStats':
        getDashboardStats();
        break;
    case 'getCustomers':
        getCustomers();
        break;
    case 'getCustomerDetails':
        getCustomerDetails($input['customerId']);
        break;
    case 'recordMeterReading':
        recordMeterReading($input);
        break;
    case 'getRecentReadings':
        getRecentReadings();
        break;
    case 'getPendingReadings':
        getPendingReadings();
        break;
    case 'getDueReadings':
        getDueReadings();
        break;
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action']);
        break;
}

// Get dashboard statistics
function getDashboardStats() {
    global $conn;
    
    try {
        // Get readings today
        $today = date('Y-m-d');
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM billing WHERE DATE(created_at) = ?");
        $stmt->bind_param("s", $today);
        $stmt->execute();
        $readingsToday = $stmt->get_result()->fetch_assoc()['count'];
        
        // Get readings yesterday for comparison
        $yesterday = date('Y-m-d', strtotime('-1 day'));
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM billing WHERE DATE(created_at) = ?");
        $stmt->bind_param("s", $yesterday);
        $stmt->execute();
        $readingsYesterday = $stmt->get_result()->fetch_assoc()['count'];
        
        // Get total customers
        $result = $conn->query("SELECT COUNT(*) as count FROM customers WHERE status = 'Active'");
        $totalCustomers = $result->fetch_assoc()['count'];
        
        // Get total customers last month for comparison
        $lastMonth = date('Y-m-d', strtotime('-30 days'));
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM customers WHERE status = 'Active' AND created_at <= ?");
        $stmt->bind_param("s", $lastMonth);
        $stmt->execute();
        $totalCustomersLastMonth = $stmt->get_result()->fetch_assoc()['count'];
        
        // Get pending readings (customers without current month billing)
        $currentMonth = date('Y-m');
        $stmt = $conn->prepare("
            SELECT COUNT(*) as count 
            FROM customers c 
            WHERE c.status = 'Active' 
            AND NOT EXISTS (
                SELECT 1 FROM billing b 
                WHERE b.customer_id = c.customer_id 
                AND DATE_FORMAT(b.created_at, '%Y-%m') = ?
            )
        ");
        $stmt->bind_param("s", $currentMonth);
        $stmt->execute();
        $pendingReadings = $stmt->get_result()->fetch_assoc()['count'];
        
        // Get average consumption this month
        $stmt = $conn->prepare("
            SELECT AVG(consumption) as avg_consumption 
            FROM billing 
            WHERE DATE_FORMAT(created_at, '%Y-%m') = ?
        ");
        $stmt->bind_param("s", $currentMonth);
        $stmt->execute();
        $result = $stmt->get_result()->fetch_assoc();
        $avgConsumption = $result['avg_consumption'] ? round($result['avg_consumption'], 2) : 0;
        
        // Get average consumption last month for comparison
        $lastMonth = date('Y-m', strtotime('-1 month'));
        $stmt = $conn->prepare("
            SELECT AVG(consumption) as avg_consumption 
            FROM billing 
            WHERE DATE_FORMAT(created_at, '%Y-%m') = ?
        ");
        $stmt->bind_param("s", $lastMonth);
        $stmt->execute();
        $result = $stmt->get_result()->fetch_assoc();
        $avgConsumptionLastMonth = $result['avg_consumption'] ? round($result['avg_consumption'], 2) : 0;
        
        echo json_encode([
            'success' => true,
            'data' => [
                'readingsToday' => $readingsToday,
                'readingsYesterday' => $readingsYesterday,
                'pendingReadings' => $pendingReadings,
                'totalCustomers' => $totalCustomers,
                'totalCustomersLastMonth' => $totalCustomersLastMonth,
                'avgConsumption' => $avgConsumption,
                'avgConsumptionLastMonth' => $avgConsumptionLastMonth
            ]
        ]);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}

// Get all customers
function getCustomers() {
    global $conn;
    
    try {
        $result = $conn->query("
            SELECT 
                c.customer_id,
                c.customer_id as account_number,
                c.name,
                c.address,
                c.contact as contact_number,
                c.email,
                c.meter_number,
                c.meter_type,
                c.installation_date,
                c.status,
                COALESCE((SELECT present_reading FROM billing 
                 WHERE customer_id = c.customer_id 
                 ORDER BY created_at DESC LIMIT 1), 0) as last_reading,
                (SELECT created_at FROM billing 
                 WHERE customer_id = c.customer_id 
                 ORDER BY created_at DESC LIMIT 1) as last_reading_date
            FROM customers c
            WHERE c.status = 'Active'
            ORDER BY c.name
        ");
        
        $customers = [];
        while ($row = $result->fetch_assoc()) {
            $customers[] = $row;
        }
        
        echo json_encode(['success' => true, 'data' => $customers]);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}

// Get customer details
function getCustomerDetails($customerId) {
    global $conn;
    
    try {
        $stmt = $conn->prepare("
            SELECT 
                c.*,
                (SELECT present_reading FROM billing 
                 WHERE customer_id = c.customer_id 
                 ORDER BY created_at DESC LIMIT 1) as last_reading,
                (SELECT created_at FROM billing 
                 WHERE customer_id = c.customer_id 
                 ORDER BY created_at DESC LIMIT 1) as last_reading_date
            FROM customers c
            WHERE c.customer_id = ?
        ");
        $stmt->bind_param("i", $customerId);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows > 0) {
            echo json_encode(['success' => true, 'data' => $result->fetch_assoc()]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Customer not found']);
        }
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}

// Record meter reading
function recordMeterReading($data) {
    global $conn;
    
    try {
        $customerId = $data['customer_id'];
        $accountNumber = $data['account_number'];
        $previousReading = $data['previous_reading'];
        $presentReading = $data['present_reading'];
        $consumption = $data['consumption'];
        $billingDate = isset($data['billing_date']) ? $data['billing_date'] : date('Y-m-d');
        $editMode = isset($data['edit_mode']) ? $data['edit_mode'] : false;
        
        // Verify customer exists
        $stmt = $conn->prepare("SELECT customer_id FROM customers WHERE customer_id = ?");
        $stmt->bind_param("s", $customerId);
        $stmt->execute();
        $customerCheck = $stmt->get_result();
        
        if ($customerCheck->num_rows === 0) {
            echo json_encode(['success' => false, 'message' => 'Customer not found in database']);
            return;
        }
        
        // Validate consumption
        if ($consumption < 0) {
            echo json_encode(['success' => false, 'message' => 'Present reading cannot be less than previous reading']);
            return;
        }
        
        // Calculate amount: ₱175 minimum (for up to 8 m³) + (₱25 × consumption above 8 m³)
        $minimumCharge = 175;
        $ratePerCubic = 25;
        $minimumCoverage = 8; // First 8 m³ covered by minimum charge
        
        if ($consumption > $minimumCoverage) {
            $chargeableConsumption = $consumption - $minimumCoverage;
            $amount = $minimumCharge + ($chargeableConsumption * $ratePerCubic);
        } else {
            $amount = $minimumCharge;
        }
        
        // Get billing month from date
        $billingMonth = date('F Y', strtotime($billingDate));
        
        // Check if reading already exists for this customer and month
        $stmt = $conn->prepare("
            SELECT bill_id FROM billing 
            WHERE customer_id = ? 
            AND billing_month = ?
        ");
        $stmt->bind_param("ss", $customerId, $billingMonth);
        $stmt->execute();
        $existingBill = $stmt->get_result();
        
        if ($existingBill->num_rows > 0 && !$editMode) {
            echo json_encode(['success' => false, 'message' => 'Reading for this month already exists']);
            return;
        }
        
        if ($existingBill->num_rows > 0 && $editMode) {
            // Update existing record
            $billData = $existingBill->fetch_assoc();
            $billId = $billData['bill_id'];
            
            $stmt = $conn->prepare("
                UPDATE billing 
                SET previous_reading = ?, 
                    present_reading = ?, 
                    consumption = ?, 
                    amount = ?
                WHERE bill_id = ?
            ");
            $stmt->bind_param("dddds", 
                $previousReading, $presentReading, $consumption, $amount, $billId
            );
            
            if ($stmt->execute()) {
                // Create notification for the customer about the update
                $notificationMessage = "Bill updated for $billingMonth. Amount: ₱" . number_format($amount, 2) . 
                                     ". Consumption: {$consumption}m³.";
                
                $notifStmt = $conn->prepare("
                    INSERT INTO notifications (customer_id, type, message, amount, status) 
                    VALUES (?, 'Bill Due', ?, ?, 'Pending')
                ");
                $notifStmt->bind_param("ssd", $customerId, $notificationMessage, $amount);
                $notifStmt->execute();
                
                echo json_encode([
                    'success' => true, 
                    'message' => 'Meter reading updated successfully',
                    'data' => [
                        'billId' => $billId,
                        'previousReading' => $previousReading,
                        'presentReading' => $presentReading,
                        'consumption' => $consumption,
                        'amount' => $amount
                    ]
                ]);
            } else {
                echo json_encode(['success' => false, 'message' => 'Failed to update reading']);
            }
        } else {
            // Insert new record
            $billId = 'BL' . str_pad(rand(1, 9999), 4, '0', STR_PAD_LEFT);
            
            $dueDate = date('Y-m-d', strtotime($billingDate . ' +15 days'));
            
            $stmt = $conn->prepare("
                INSERT INTO billing (
                    bill_id, customer_id, billing_month, 
                    previous_reading, present_reading, consumption, 
                    amount, due_date, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
            ");
            $stmt->bind_param("sssdddds", 
                $billId, $customerId, $billingMonth, 
                $previousReading, $presentReading, $consumption, $amount, $dueDate
            );
            
            if ($stmt->execute()) {
                // Create notification for the customer
                $notificationMessage = "New bill generated for $billingMonth. Amount: ₱" . number_format($amount, 2) . 
                                     ". Consumption: {$consumption}m³. Due date: " . date('M d, Y', strtotime($dueDate)) . ".";
                
                $notifStmt = $conn->prepare("
                    INSERT INTO notifications (customer_id, type, message, amount, status) 
                    VALUES (?, 'Bill Due', ?, ?, 'Pending')
                ");
                $notifStmt->bind_param("ssd", $customerId, $notificationMessage, $amount);
                $notifStmt->execute();
                
                echo json_encode([
                    'success' => true, 
                    'message' => 'Meter reading recorded successfully',
                    'data' => [
                        'billId' => $billId,
                        'previousReading' => $previousReading,
                        'presentReading' => $presentReading,
                        'consumption' => $consumption,
                        'amount' => $amount
                    ]
                ]);
            } else {
                echo json_encode(['success' => false, 'message' => 'Failed to record reading: ' . $stmt->error]);
            }
        }
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}

// Get recent readings
function getRecentReadings() {
    global $conn;
    
    try {
        $result = $conn->query("
            SELECT 
                b.bill_id,
                b.created_at as billing_date,
                b.previous_reading,
                b.present_reading,
                b.consumption,
                b.status,
                c.customer_id as account_number,
                c.name as customer_name
            FROM billing b
            JOIN customers c ON b.customer_id = c.customer_id
            ORDER BY b.created_at DESC
            LIMIT 10
        ");
        
        $readings = [];
        while ($row = $result->fetch_assoc()) {
            $readings[] = $row;
        }
        
        echo json_encode(['success' => true, 'data' => $readings]);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}

// Get pending readings
function getPendingReadings() {
    global $conn;
    
    try {
        $currentMonth = date('Y-m');
        $result = $conn->query("
            SELECT 
                c.customer_id,
                c.customer_id as account_number,
                c.name as customer_name,
                c.address,
                c.meter_number,
                (SELECT present_reading FROM billing 
                 WHERE customer_id = c.customer_id 
                 ORDER BY created_at DESC LIMIT 1) as last_reading
            FROM customers c
            WHERE c.status = 'Active'
            AND NOT EXISTS (
                SELECT 1 FROM billing b 
                WHERE b.customer_id = c.customer_id 
                AND DATE_FORMAT(b.created_at, '%Y-%m') = '$currentMonth'
            )
            ORDER BY c.account_number
        ");
        
        $pending = [];
        while ($row = $result->fetch_assoc()) {
            $pending[] = $row;
        }
        
        echo json_encode(['success' => true, 'data' => $pending]);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}

// Get customers with due meter readings based on installation date
function getDueReadings() {
    global $conn;
    
    $filter = $_GET['filter'] ?? 'week';
    
    try {
        // Build date filter based on selected option
        $dateFilter = '';
        switch($filter) {
            case 'overdue':
                $dateFilter = "HAVING days_until_due < 0";
                break;
            case 'today':
                $dateFilter = "HAVING days_until_due = 0";
                break;
            case 'week':
                $dateFilter = "HAVING days_until_due BETWEEN 0 AND 7";
                break;
            case 'month':
                $dateFilter = "HAVING days_until_due BETWEEN 0 AND 30";
                break;
            case 'all':
                $dateFilter = "";
                break;
        }
        
        $query = "
            SELECT 
                c.customer_id,
                c.name,
                c.meter_number,
                c.installation_date,
                MAX(b.created_at) as last_reading_date,
                -- Calculate next due date: if customer has readings, 1 month from last reading
                -- Otherwise, 1 month from installation date
                CASE
                    WHEN MAX(b.created_at) IS NOT NULL THEN
                        DATE_ADD(DATE(MAX(b.created_at)), INTERVAL 1 MONTH)
                    ELSE
                        DATE_ADD(DATE(c.installation_date), INTERVAL 1 MONTH)
                END as next_due_date,
                -- Calculate days until due
                CASE
                    WHEN MAX(b.created_at) IS NOT NULL THEN
                        DATEDIFF(DATE_ADD(DATE(MAX(b.created_at)), INTERVAL 1 MONTH), CURDATE())
                    ELSE
                        DATEDIFF(DATE_ADD(DATE(c.installation_date), INTERVAL 1 MONTH), CURDATE())
                END as days_until_due
            FROM customers c
            LEFT JOIN billing b ON c.customer_id = b.customer_id
            WHERE c.status = 'Active' AND c.installation_date IS NOT NULL
            GROUP BY c.customer_id
            $dateFilter
            ORDER BY 
                CASE 
                    WHEN CASE
                        WHEN MAX(b.created_at) IS NOT NULL THEN
                            DATEDIFF(DATE_ADD(DATE(MAX(b.created_at)), INTERVAL 1 MONTH), CURDATE())
                        ELSE
                            DATEDIFF(DATE_ADD(DATE(c.installation_date), INTERVAL 1 MONTH), CURDATE())
                    END < 0 THEN 0
                    WHEN CASE
                        WHEN MAX(b.created_at) IS NOT NULL THEN
                            DATEDIFF(DATE_ADD(DATE(MAX(b.created_at)), INTERVAL 1 MONTH), CURDATE())
                        ELSE
                            DATEDIFF(DATE_ADD(DATE(c.installation_date), INTERVAL 1 MONTH), CURDATE())
                    END = 0 THEN 1
                    WHEN CASE
                        WHEN MAX(b.created_at) IS NOT NULL THEN
                            DATEDIFF(DATE_ADD(DATE(MAX(b.created_at)), INTERVAL 1 MONTH), CURDATE())
                        ELSE
                            DATEDIFF(DATE_ADD(DATE(c.installation_date), INTERVAL 1 MONTH), CURDATE())
                    END BETWEEN 1 AND 3 THEN 2
                    ELSE 3
                END,
                days_until_due ASC
        ";
        
        $result = $conn->query($query);
        
        if (!$result) {
            throw new Exception('Query failed: ' . $conn->error);
        }
        
        $customers = [];
        while ($row = $result->fetch_assoc()) {
            $customers[] = $row;
        }
        
        echo json_encode([
            'success' => true, 
            'data' => [
                'customers' => $customers,
                'count' => count($customers)
            ]
        ]);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}
?>
