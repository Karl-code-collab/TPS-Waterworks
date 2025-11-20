<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
validateSession();

// GET - Fetch all reports
if ($method === 'GET') {
    checkRole(['Administrator', 'Staff']);
    
    $type = $_GET['type'] ?? '';
    
    $query = "SELECT * FROM reports";
    if (!empty($type)) {
        $query .= " WHERE report_type = ?";
        $stmt = $conn->prepare($query . " ORDER BY generated_date DESC");
        $stmt->bind_param("s", $type);
    } else {
        $stmt = $conn->prepare($query . " ORDER BY generated_date DESC");
    }
    
    $stmt->execute();
    $result = $stmt->get_result();
    $reports = $result->fetch_all(MYSQLI_ASSOC);
    sendResponse(true, $reports);
}

// POST - Generate new report
if ($method === 'POST') {
    checkRole(['Administrator', 'Staff']);
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $reportName = $data['report_name'] ?? '';
    $reportType = $data['report_type'] ?? '';
    
    if (empty($reportName) || empty($reportType)) {
        sendResponse(false, null, 'Report name and type are required');
    }
    
    $generatedDate = date('Y-m-d');
    $recordsCount = 0;
    $totalValue = 0;
    
    // Calculate based on report type
    switch ($reportType) {
        case 'Collection':
            $stmt = $conn->query("SELECT COUNT(*) as count, SUM(amount) as total FROM transactions WHERE type = 'Payment'");
            $result = $stmt->fetch_assoc();
            $recordsCount = $result['count'];
            $totalValue = $result['total'];
            break;
        case 'Usage':
            $stmt = $conn->query("SELECT COUNT(*) as count, SUM(consumption) as total FROM water_consumption");
            $result = $stmt->fetch_assoc();
            $recordsCount = $result['count'];
            $totalValue = $result['total'];
            break;
        case 'Receivables':
            $stmt = $conn->query("SELECT COUNT(*) as count, SUM(balance) as total FROM customers WHERE balance > 0");
            $result = $stmt->fetch_assoc();
            $recordsCount = $result['count'];
            $totalValue = $result['total'];
            break;
        case 'Payment':
            $stmt = $conn->query("SELECT COUNT(*) as count, SUM(amount) as total FROM transactions WHERE type = 'Payment'");
            $result = $stmt->fetch_assoc();
            $recordsCount = $result['count'];
            $totalValue = $result['total'];
            break;
        case 'Customer':
            $stmt = $conn->query("SELECT COUNT(*) as count FROM customers");
            $result = $stmt->fetch_assoc();
            $recordsCount = $result['count'];
            break;
    }
    
    $stmt = $conn->prepare("INSERT INTO reports (report_name, report_type, generated_date, records_count, total_value, status) VALUES (?, ?, ?, ?, ?, 'Completed')");
    $stmt->bind_param("sssid", $reportName, $reportType, $generatedDate, $recordsCount, $totalValue);
    
    if ($stmt->execute()) {
        sendResponse(true, ['report_id' => $conn->insert_id], 'Report generated successfully');
    } else {
        sendResponse(false, null, 'Failed to generate report');
    }
}

sendResponse(false, null, 'Invalid request');
?>
