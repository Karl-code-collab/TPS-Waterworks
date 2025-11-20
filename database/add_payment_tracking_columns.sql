-- Add payment tracking columns to support payment proof and payment date tracking
-- Run this SQL file in phpMyAdmin or MySQL command line

USE tps_waterworks;

-- Add proof_of_payment column to transactions table if it doesn't exist
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS proof_of_payment VARCHAR(255) DEFAULT NULL 
COMMENT 'Path to uploaded payment proof image'
AFTER reference;

-- Add paid_date column to billing table if it doesn't exist
ALTER TABLE billing 
ADD COLUMN IF NOT EXISTS paid_date DATETIME DEFAULT NULL 
COMMENT 'Date and time when bill was paid'
AFTER status;

-- Verify the changes
DESCRIBE transactions;
DESCRIBE billing;

SELECT 'Payment tracking columns added successfully!' as Status;
