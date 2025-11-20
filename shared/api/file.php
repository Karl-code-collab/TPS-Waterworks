<?php
require_once 'config.php';

// Simple, secure file proxy for serving uploads/payment_proofs files.
// Usage: file.php?path=uploads/payment_proofs/filename.jpg

if (!isset($_GET['path']) || empty($_GET['path'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Missing path']);
    exit();
}

$requested = $_GET['path'];

// Basic sanitization: prevent traversal
if (strpos($requested, '..') !== false) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid path']);
    exit();
}

// Only allow files under uploads/
$allowedPrefix = 'uploads/';
if (strpos($requested, $allowedPrefix) !== 0) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Forbidden']);
    exit();
}

// Resolve the real file path relative to this script
$baseDir = realpath(__DIR__ . '/../'); // project root
$filePath = realpath($baseDir . '/' . $requested);

// Ensure file exists and is under project uploads dir
if (!$filePath || strpos($filePath, $baseDir . DIRECTORY_SEPARATOR . 'uploads') !== 0 || !file_exists($filePath)) {
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'File not found']);
    exit();
}

// Determine MIME type
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $filePath);
finfo_close($finfo);

// Send file with proper headers
header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($filePath));
// Let browsers cache images for a short time
header('Cache-Control: max-age=3600, public');

// Stream file
readfile($filePath);
exit();

?>
