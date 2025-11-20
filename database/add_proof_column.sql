-- Add proof_of_payment column to transactions table
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS proof_of_payment VARCHAR(255) DEFAULT NULL 
AFTER reference;
