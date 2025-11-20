<?php
// Test password verification
$password = "password";
$hash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

echo "Testing password verification:\n";
echo "Password: " . $password . "\n";
echo "Hash: " . $hash . "\n";
echo "Verification result: " . (password_verify($password, $hash) ? "SUCCESS" : "FAILED") . "\n\n";

// Generate a new hash for "password"
$newHash = password_hash("password", PASSWORD_DEFAULT);
echo "New hash generated: " . $newHash . "\n";
echo "Verification with new hash: " . (password_verify($password, $newHash) ? "SUCCESS" : "FAILED") . "\n";
?>
