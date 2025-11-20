-- Update Billing Table Schema
-- Run this script to update your existing database

USE tps_waterworks;

-- Rename period column to billing_month if it exists
ALTER TABLE billing CHANGE COLUMN `period` billing_month VARCHAR(20);

-- Add new columns to billing table (run each ALTER statement separately if needed)
ALTER TABLE billing ADD COLUMN present_reading DECIMAL(10, 2) DEFAULT 0;
ALTER TABLE billing ADD COLUMN previous_reading DECIMAL(10, 2) DEFAULT 0;
ALTER TABLE billing ADD COLUMN consumption DECIMAL(10, 2) DEFAULT 0;

-- Update existing records with sample data

UPDATE billing SET 
    present_reading = CASE bill_id
        WHEN 'BL001' THEN 2027.00
        WHEN 'BL002' THEN 2145.00
        WHEN 'BL003' THEN 1950.00
        WHEN 'BL004' THEN 1725.00
        WHEN 'BL005' THEN 2380.00
        ELSE 0
    END,
    previous_reading = CASE bill_id
        WHEN 'BL001' THEN 2016.00
        WHEN 'BL002' THEN 2120.00
        WHEN 'BL003' THEN 1918.00
        WHEN 'BL004' THEN 1708.00
        WHEN 'BL005' THEN 2337.00
        ELSE 0
    END,
    consumption = CASE bill_id
        WHEN 'BL001' THEN 11.00
        WHEN 'BL002' THEN 25.00
        WHEN 'BL003' THEN 32.00
        WHEN 'BL004' THEN 17.00
        WHEN 'BL005' THEN 43.00
        ELSE 0
    END,
    amount = CASE bill_id
        WHEN 'BL001' THEN 275.00
        WHEN 'BL002' THEN 625.00
        WHEN 'BL003' THEN 960.00
        WHEN 'BL004' THEN 425.00
        WHEN 'BL005' THEN 1290.00
        ELSE amount
    END
WHERE bill_id IN ('BL001', 'BL002', 'BL003', 'BL004', 'BL005');

-- Drop the old period column (optional - uncomment if you want to remove it)
-- ALTER TABLE billing DROP COLUMN period;

-- Verify the update
SELECT * FROM billing;
