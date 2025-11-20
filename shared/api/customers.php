<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

// GET - Fetch all customers or single customer
if ($method === 'GET') {
    // Get customer dashboard overview
    if (isset($_GET['action']) && $_GET['action'] === 'overview') {
        $customerId = $_GET['customer_id'] ?? '';
        
        if (empty($customerId)) {
            sendResponse(false, null, 'Customer ID is required');
        }
        
        try {
            // Get customer info
            $stmt = $conn->prepare("SELECT customer_id, name, address, contact, email, status, balance, created_at FROM customers WHERE customer_id = ?");
            $stmt->bind_param("s", $customerId);
            $stmt->execute();
            $result = $stmt->get_result();
            $customer = $result->fetch_assoc();
            
            if (!$customer) {
                sendResponse(false, null, 'Customer not found');
            }
            
            // Get latest bill (most recent)
            $stmt = $conn->prepare("SELECT amount, status, consumption FROM billing WHERE customer_id = ? ORDER BY created_at DESC LIMIT 1");
            $stmt->bind_param("s", $customerId);
            $stmt->execute();
            $result = $stmt->get_result();
            $latestBill = $result->fetch_assoc();
            
            // Get previous bill (second most recent) for comparison
            $stmt = $conn->prepare("SELECT amount, consumption FROM billing WHERE customer_id = ? ORDER BY created_at DESC LIMIT 1 OFFSET 1");
            $stmt->bind_param("s", $customerId);
            $stmt->execute();
            $result = $stmt->get_result();
            $previousBill = $result->fetch_assoc();
            
            // Get previous balance (sum of all unpaid bills minus current month)
            $stmt = $conn->prepare("SELECT SUM(amount) as total FROM billing WHERE customer_id = ? AND status != 'Paid' AND created_at < (SELECT MAX(created_at) FROM billing WHERE customer_id = ?)");
            $stmt->bind_param("ss", $customerId, $customerId);
            $stmt->execute();
            $result = $stmt->get_result();
            $previousBalanceData = $result->fetch_assoc();
            $previousBalance = floatval($previousBalanceData['total'] ?? 0);
            
            // Get recent bills for table
            $stmt = $conn->prepare("SELECT bill_id, billing_month, consumption, amount, due_date, status FROM billing WHERE customer_id = ? ORDER BY created_at DESC LIMIT 3");
            $stmt->bind_param("s", $customerId);
            $stmt->execute();
            $result = $stmt->get_result();
            $recentBills = [];
            while ($row = $result->fetch_assoc()) {
                $recentBills[] = [
                    'bill_id' => $row['bill_id'],
                    'period' => $row['billing_month'],
                    'consumption' => $row['consumption'],
                    'amount' => $row['amount'],
                    'due_date' => $row['due_date'],
                    'status' => strtoupper($row['status'])
                ];
            }
            
            // Get usage data for chart (simplified - last 12 bills)
            $stmt = $conn->prepare("SELECT consumption FROM billing WHERE customer_id = ? ORDER BY created_at DESC LIMIT 12");
            $stmt->bind_param("s", $customerId);
            $stmt->execute();
            $result = $stmt->get_result();
            $usageData = [];
            $months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            $currentMonth = intval(date('n')) - 1;
            $index = 0;
            
            while ($row = $result->fetch_assoc() && $index < 12) {
                $monthIndex = ($currentMonth - $index + 12) % 12;
                $usageData[] = [
                    'month' => $months[$monthIndex],
                    'usage' => floatval($row['consumption']),
                    'average' => 22.0
                ];
                $index++;
            }
            $usageData = array_reverse($usageData);
            
            // Calculate actual outstanding balance from unpaid bills only
            $stmt = $conn->prepare("SELECT SUM(amount) as total FROM billing WHERE customer_id = ? AND (status = 'Pending' OR status = 'Overdue')");
            $stmt->bind_param("s", $customerId);
            $stmt->execute();
            $result = $stmt->get_result();
            $balanceData = $result->fetch_assoc();
            $actualBalance = floatval($balanceData['total'] ?? 0);
            
            // Build response
            $overview = [
                'balance' => $actualBalance,
                'previous_balance' => $previousBalance,
                'pending_bills' => $latestBill && $latestBill['status'] !== 'Paid' ? floatval($latestBill['amount']) : 0.0,
                'previous_month_bill' => $previousBill ? floatval($previousBill['amount']) : 0.0,
                'current_usage' => $latestBill ? floatval($latestBill['consumption']) : 0.0,
                'previous_usage' => $previousBill ? floatval($previousBill['consumption']) : 0.0,
                'account_status' => $customer['status'],
                'customer_since' => date('F Y', strtotime($customer['created_at'])),
                'service_address' => $customer['address'] ?? 'N/A',
                'contact_number' => $customer['contact'] ?? 'N/A',
                'usage_data' => $usageData,
                'recent_bills' => $recentBills
            ];
            
            sendResponse(true, $overview, '');
            
        } catch (Exception $e) {
            sendResponse(false, null, 'Error loading dashboard: ' . $e->getMessage());
        }
    }
    // Get customer profile
    else if (isset($_GET['action']) && $_GET['action'] === 'profile') {
        $customerId = $_GET['customer_id'] ?? '';
        
        if (empty($customerId)) {
            sendResponse(false, null, 'Customer ID is required');
        }
        
        $stmt = $conn->prepare("
            SELECT 
                c.customer_id as account_number,
                c.name,
                c.address,
                c.contact as contact_number,
                c.email,
                c.status,
                c.created_at,
                (SELECT present_reading FROM billing 
                 WHERE customer_id = c.customer_id 
                 ORDER BY created_at DESC LIMIT 1) as last_reading,
                (SELECT created_at FROM billing 
                 WHERE customer_id = c.customer_id 
                 ORDER BY created_at DESC LIMIT 1) as last_reading_date
            FROM customers c
            WHERE c.customer_id = ?
        ");
        $stmt->bind_param("s", $customerId);
        $stmt->execute();
        $result = $stmt->get_result();
        $profile = $result->fetch_assoc();
        
        if ($profile) {
            // Get meter info from database
            $meterStmt = $conn->prepare("SELECT meter_number, meter_type, installation_date FROM customers WHERE customer_id = ?");
            $meterStmt->bind_param("s", $customerId);
            $meterStmt->execute();
            $meterResult = $meterStmt->get_result();
            $meterData = $meterResult->fetch_assoc();
            
            $profile['meter'] = [
                'number' => $meterData['meter_number'] ?? 'N/A',
                'type' => $meterData['meter_type'] ?? 'Digital',
                'installation_date' => $meterData['installation_date'] ?? $profile['created_at'],
                'last_reading' => $profile['last_reading'] ?? '0.00',
                'last_reading_date' => $profile['last_reading_date']
            ];
            sendResponse(true, $profile);
        } else {
            sendResponse(false, null, 'Customer not found');
        }
    }
    // Get customer consumption data
    else if (isset($_GET['action']) && $_GET['action'] === 'consumption') {
        $customerId = $_GET['customer_id'] ?? '';
        
        if (empty($customerId)) {
            sendResponse(false, null, 'Customer ID is required');
        }
        
        try {
            // Get usage history (last 12 months)
            $stmt = $conn->prepare("
                SELECT 
                    billing_month as period,
                    previous_reading,
                    present_reading as current_reading,
                    consumption,
                    amount,
                    created_at as reading_date
                FROM billing 
                WHERE customer_id = ?
                ORDER BY created_at DESC
                LIMIT 12
            ");
            $stmt->bind_param("s", $customerId);
            $stmt->execute();
            $result = $stmt->get_result();
            
            $usageHistory = [];
            $consumptions = [];
            $chartLabels = [];
            $chartValues = [];
            
            while ($row = $result->fetch_assoc()) {
                $consumption = floatval($row['consumption']);
                $consumptions[] = $consumption;
                
                $usageHistory[] = [
                    'period' => $row['period'],
                    'previous_reading' => floatval($row['previous_reading']),
                    'current_reading' => floatval($row['current_reading']),
                    'consumption' => $consumption,
                    'amount_billed' => floatval($row['amount']),
                    'reading_date' => $row['reading_date']
                ];
                
                // Build chart data (reverse order for display)
                $monthParts = explode(' ', $row['period']);
                $chartLabels[] = substr($monthParts[0], 0, 3);
                $chartValues[] = $consumption;
            }
            
            // Reverse for chronological order
            $chartLabels = array_reverse($chartLabels);
            $chartValues = array_reverse($chartValues);
            
            // Calculate summary stats
            $currentMonth = count($consumptions) > 0 ? $consumptions[0] : 0;
            $prevMonth = count($consumptions) > 1 ? $consumptions[1] : 0;
            $avgUsage = count($consumptions) > 0 ? array_sum($consumptions) / count($consumptions) : 0;
            $maxUsage = count($consumptions) > 0 ? max($consumptions) : 0;
            $minUsage = count($consumptions) > 0 ? min($consumptions) : 0;
            
            // Calculate month change percentage
            $monthChange = 0;
            if ($prevMonth > 0) {
                $monthChange = (($currentMonth - $prevMonth) / $prevMonth) * 100;
            }
            
            // Find max/min months
            $maxIndex = count($consumptions) > 0 ? array_search($maxUsage, $consumptions) : 0;
            $minIndex = count($consumptions) > 0 ? array_search($minUsage, $consumptions) : 0;
            $maxMonth = count($usageHistory) > $maxIndex ? $usageHistory[$maxIndex]['period'] : 'N/A';
            $minMonth = count($usageHistory) > $minIndex ? $usageHistory[$minIndex]['period'] : 'N/A';
            
            $consumptionData = [
                'summary' => [
                    'current_month' => round($currentMonth, 2),
                    'average' => round($avgUsage, 2),
                    'max' => round($maxUsage, 2),
                    'min' => round($minUsage, 2),
                    'month_change' => round($monthChange, 1),
                    'max_month' => $maxMonth,
                    'min_month' => $minMonth
                ],
                'usage_history' => $usageHistory,
                'chart_data' => [
                    'labels' => $chartLabels,
                    'values' => $chartValues
                ]
            ];
            
            sendResponse(true, $consumptionData, '');
            
        } catch (Exception $e) {
            sendResponse(false, null, 'Error loading consumption data: ' . $e->getMessage());
        }
    }
    else if (isset($_GET['id'])) {
        $id = $_GET['id'];
        $stmt = $conn->prepare("SELECT * FROM customers WHERE customer_id = ?");
        $stmt->bind_param("s", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        $customer = $result->fetch_assoc();
        sendResponse(true, $customer);
    } else {
        $search = $_GET['search'] ?? '';
        $query = "SELECT * FROM customers";
        
        if (!empty($search)) {
            $query .= " WHERE name LIKE ? OR customer_id LIKE ?";
            $stmt = $conn->prepare($query);
            $searchParam = "%$search%";
            $stmt->bind_param("ss", $searchParam, $searchParam);
        } else {
            $stmt = $conn->prepare($query);
        }
        
        $stmt->execute();
        $result = $stmt->get_result();
        $customers = $result->fetch_all(MYSQLI_ASSOC);
        sendResponse(true, $customers);
    }
}

// POST - Create new customer or handle actions
if ($method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $action = $data['action'] ?? 'create';
    
    // Change password
    if ($action === 'change_password') {
        $customerId = $data['customer_id'] ?? '';
        $currentPassword = $data['current_password'] ?? '';
        $newPassword = $data['new_password'] ?? '';
        
        if (empty($customerId) || empty($currentPassword) || empty($newPassword)) {
            sendResponse(false, null, 'All fields are required');
        }
        
        // Get current password hash
        $stmt = $conn->prepare("SELECT password FROM customers WHERE customer_id = ?");
        $stmt->bind_param("s", $customerId);
        $stmt->execute();
        $result = $stmt->get_result();
        $customer = $result->fetch_assoc();
        
        if (!$customer) {
            sendResponse(false, null, 'Customer not found');
        }
        
        // Verify current password
        if (!password_verify($currentPassword, $customer['password'])) {
            sendResponse(false, null, 'Current password is incorrect');
        }
        
        // Update password
        $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
        $stmt = $conn->prepare("UPDATE customers SET password = ? WHERE customer_id = ?");
        $stmt->bind_param("ss", $hashedPassword, $customerId);
        
        if ($stmt->execute()) {
            sendResponse(true, null, 'Password changed successfully');
        } else {
            sendResponse(false, null, 'Failed to change password');
        }
    }
    // Create new customer
    else {
        $name = $data['name'] ?? '';
        $address = $data['address'] ?? '';
        $contact = $data['contact'] ?? '';
        $email = $data['email'] ?? '';
        $meterNumber = $data['meter_number'] ?? '';
        $meterType = $data['meter_type'] ?? 'Digital';
        $installationDate = $data['installation_date'] ?? '';
        
        if (empty($name) || empty($address) || empty($meterNumber) || empty($installationDate)) {
            sendResponse(false, null, 'Name, address, meter number, and installation date are required');
        }
        
        // Generate customer ID
        $result = $conn->query("SELECT customer_id FROM customers ORDER BY customer_id DESC LIMIT 1");
        $lastId = $result->fetch_assoc();
        $newIdNum = $lastId ? intval(substr($lastId['customer_id'], 2)) + 1 : 1;
        $customerId = 'CS' . str_pad($newIdNum, 3, '0', STR_PAD_LEFT);
        
        // Generate email if not provided
        if (empty($email)) {
            $emailName = strtolower(str_replace(' ', '.', $name));
            $email = $emailName . '@customer.clrw.gov.ph';
        }
        
        // Default password (should be changed by customer)
        $defaultPassword = password_hash('password123', PASSWORD_DEFAULT);
        
        $stmt = $conn->prepare("INSERT INTO customers (customer_id, name, address, contact, email, password, meter_number, meter_type, installation_date, status, balance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', 0.00)");
        $stmt->bind_param("sssssssss", $customerId, $name, $address, $contact, $email, $defaultPassword, $meterNumber, $meterType, $installationDate);
        
        if ($stmt->execute()) {
            sendResponse(true, ['customer_id' => $customerId], 'Customer added successfully');
        } else {
            sendResponse(false, null, 'Failed to add customer: ' . $stmt->error);
        }
    }
}

// PUT - Update customer
if ($method === 'PUT') {
    $data = json_decode(file_get_contents('php://input'), true);
    $action = $data['action'] ?? 'update';
    
    // Update profile (customer self-update)
    if ($action === 'update_profile') {
        $customerId = $data['customer_id'] ?? '';
        $name = $data['name'] ?? '';
        $address = $data['address'] ?? '';
        $contact = $data['contact'] ?? '';
        $email = $data['email'] ?? '';
        
        if (empty($customerId) || empty($name) || empty($address)) {
            sendResponse(false, null, 'Customer ID, name, and address are required');
        }
        
        $stmt = $conn->prepare("UPDATE customers SET name = ?, address = ?, contact = ?, email = ? WHERE customer_id = ?");
        $stmt->bind_param("sssss", $name, $address, $contact, $email, $customerId);
        
        if ($stmt->execute()) {
            sendResponse(true, null, 'Profile updated successfully');
        } else {
            sendResponse(false, null, 'Failed to update profile');
        }
    }
    // Admin update
    else {
        $customerId = $data['customer_id'] ?? '';
        $name = $data['name'] ?? '';
        $address = $data['address'] ?? '';
        $contact = $data['contact'] ?? '';
        $email = $data['email'] ?? '';
        $status = $data['status'] ?? '';
        $meterNumber = $data['meter_number'] ?? '';
        $meterType = $data['meter_type'] ?? 'Digital';
        $installationDate = $data['installation_date'] ?? '';
        
        if (empty($customerId)) {
            sendResponse(false, null, 'Customer ID is required');
        }
        
        $stmt = $conn->prepare("UPDATE customers SET name = ?, address = ?, contact = ?, email = ?, status = ?, meter_number = ?, meter_type = ?, installation_date = ? WHERE customer_id = ?");
        $stmt->bind_param("sssssssss", $name, $address, $contact, $email, $status, $meterNumber, $meterType, $installationDate, $customerId);
        
        if ($stmt->execute()) {
            sendResponse(true, null, 'Customer updated successfully');
        } else {
            sendResponse(false, null, 'Failed to update customer: ' . $stmt->error);
        }
    }
}

// DELETE - Delete customer
if ($method === 'DELETE') {
    // checkRole(['Administrator']); // Commented out for now
    
    $data = json_decode(file_get_contents('php://input'), true);
    $customerId = $data['customer_id'] ?? '';
    
    if (empty($customerId)) {
        sendResponse(false, null, 'Customer ID is required');
    }
    
    $stmt = $conn->prepare("DELETE FROM customers WHERE customer_id = ?");
    $stmt->bind_param("s", $customerId);
    
    if ($stmt->execute()) {
        sendResponse(true, null, 'Customer deleted successfully');
    } else {
        sendResponse(false, null, 'Failed to delete customer');
    }
}

sendResponse(false, null, 'Invalid request');
?>
