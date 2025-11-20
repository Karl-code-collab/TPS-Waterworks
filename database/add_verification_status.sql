-- Add payment_status column to billing table for tracking verification status
ALTER TABLE billing 
ADD COLUMN IF NOT EXISTS payment_status ENUM('None', 'For Verification', 'Verified', 'Rejected') DEFAULT 'None'
AFTER status;

-- Update existing records: set payment_status based on current status
UPDATE billing 
SET payment_status = CASE 
    WHEN status = 'Paid' THEN 'Verified'
    ELSE 'None'
END
WHERE payment_status = 'None';
