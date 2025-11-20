-- Update customers table to support customer login
-- Add email and password fields to customers table

-- Add email column (nullable initially to avoid errors with existing data)
ALTER TABLE customers 
ADD COLUMN email VARCHAR(100) UNIQUE AFTER contact;

-- Add password column
ALTER TABLE customers 
ADD COLUMN password VARCHAR(255) AFTER email;

-- Update existing customers with sample email and hashed passwords
-- Password: password123
UPDATE customers SET 
    email = CONCAT(LOWER(REPLACE(name, ' ', '.')), '@customer.clrw.gov.ph'),
    password = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
WHERE email IS NULL;

-- Make password NOT NULL after updating existing records
ALTER TABLE customers 
MODIFY COLUMN password VARCHAR(255) NOT NULL;

-- Note: The password hash is for 'password123'
-- In production, each customer should have their own secure password
