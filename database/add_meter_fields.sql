-- Add meter information fields to customers table

USE tps_waterworks;

-- Add new columns for meter information
ALTER TABLE customers 
ADD COLUMN meter_number VARCHAR(50) UNIQUE AFTER email,
ADD COLUMN meter_type ENUM('Digital', 'Analog') DEFAULT 'Digital' AFTER meter_number,
ADD COLUMN installation_date DATE AFTER meter_type;

-- Update existing customers with default meter data
UPDATE customers 
SET meter_number = CONCAT('MTR-', LPAD(SUBSTRING(customer_id, 3), 3, '0')),
    meter_type = 'Digital',
    installation_date = CURDATE()
WHERE meter_number IS NULL;

-- Verify the changes
SELECT customer_id, name, meter_number, meter_type, installation_date 
FROM customers;
