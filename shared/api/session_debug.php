<?php
require_once 'config.php';

// Development helper: returns current session, cookies, and headers to help debug auth issues.
// Access is intentionally limited to requests coming from localhost or same host.

$host = $_SERVER['HTTP_HOST'] ?? '';
$remote = $_SERVER['REMOTE_ADDR'] ?? '';

// Allow if host contains 'localhost' or request comes from loopback
if (stripos($host, 'localhost') === false && !in_array($remote, ['127.0.0.1', '::1'])) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Forbidden']);
    exit();
}

$headers = [];
foreach ($_SERVER as $k => $v) {
    if (strpos($k, 'HTTP_') === 0) {
        $name = str_replace('HTTP_', '', $k);
        $headers[$name] = $v;
    }
}

// Build response
$resp = [
    'success' => true,
    'server_time' => date('c'),
    'remote_addr' => $remote,
    'host' => $host,
    'cookies' => $_COOKIE,
    'session' => isset($_SESSION) ? $_SESSION : null,
    'headers' => $headers
];

echo json_encode($resp, JSON_PRETTY_PRINT);
exit();
?>
