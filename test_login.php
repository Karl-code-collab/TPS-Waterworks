<?php
// Test login endpoint
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Simulate POST request
$_SERVER['REQUEST_METHOD'] = 'POST';

// Create JSON input
$testData = json_encode([
    'action' => 'unified_login',
    'username' => 'CS001',
    'password' => 'password'
]);

// Save to temporary file to simulate php://input
$tmpFile = tempnam(sys_get_temp_dir(), 'test_');
file_put_contents($tmpFile, $testData);

// Now include the auth.php file
// We need to mock php://input
echo "Testing login endpoint with CS001/password\n";
echo "==========================================\n\n";

// Direct database test
$conn = new mysqli('localhost', 'root', '', 'tps_waterworks');

$username = 'CS001';
$password = 'password';

$stmt = $conn->prepare("SELECT customer_id, name, email, password, status, 'Customer' as role FROM customers WHERE customer_id = ?");
$stmt->bind_param('s', $username);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $user = $result->fetch_assoc();
    echo "User found: " . $user['name'] . "\n";
    echo "Status: " . $user['status'] . "\n";
    
    if (password_verify($password, $user['password'])) {
        echo "Password verification: SUCCESS\n";
        echo "\n✓ Login should work!\n";
    } else {
        echo "Password verification: FAILED\n";
        echo "\n✗ Login should fail!\n";
    }
} else {
    echo "User not found\n";
}

// Now test with actual API call simulation
echo "\n\nTesting API endpoint...\n";
echo "==========================================\n";

// Make a cURL request to the actual endpoint
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, "http://localhost/TPS%20Water%20Works/shared/api/auth.php");
curl_setopt($ch, CURLOPT_POST, 1);
curl_setopt($ch, CURLOPT_POSTFIELDS, $testData);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, array(
    'Content-Type: application/json',
    'Content-Length: ' . strlen($testData)
));

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo "HTTP Code: " . $httpCode . "\n";
echo "Response: " . $response . "\n";

$responseData = json_decode($response, true);
if ($responseData) {
    echo "\nParsed response:\n";
    print_r($responseData);
} else {
    echo "\nFailed to parse JSON response\n";
    echo "Raw response:\n" . $response . "\n";
}

$conn->close();
?>
