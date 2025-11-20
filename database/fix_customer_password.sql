-- Quick fix: Update customer CS001 password
-- Run this in phpMyAdmin or MySQL console

USE tps_waterworks;

-- Update customer CS001 with a known password hash
UPDATE customers 
SET password = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
WHERE customer_id = 'CS001';

-- Verify the update
SELECT customer_id, name, email, status, password 
FROM customers 
WHERE customer_id = 'CS001';
