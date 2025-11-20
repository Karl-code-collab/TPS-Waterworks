-- Add payment_status column to transactions table
-- This tracks whether a payment was approved, rejected, or is pending verification

USE tps_waterworks;

-- Add payment_status column if it doesn't exist
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS payment_status ENUM('Pending', 'Verified', 'Rejected') DEFAULT 'Pending' AFTER reference;

-- Update existing records:
-- Set cash payments and old records to 'Verified' (since they were auto-approved before)
UPDATE transactions 
SET payment_status = 'Verified' 
WHERE payment_status IS NULL OR payment_status = 'Pending';

-- Add index for better query performance
CREATE INDEX idx_payment_status ON transactions(payment_status);
CREATE INDEX idx_customer_payment_status ON transactions(customer_id, payment_status);

-- Display the updated structure
DESCRIBE transactions;

-- Show sample data
SELECT transaction_id, customer_id, type, amount, method, payment_status, date_time 
FROM transactions 
LIMIT 10;
