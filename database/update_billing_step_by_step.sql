-- Step 1: Rename period to billing_month
-- Copy and run this first
ALTER TABLE billing CHANGE COLUMN `period` billing_month VARCHAR(20);

-- Step 2: Add present_reading column
-- Copy and run this second
ALTER TABLE billing ADD COLUMN present_reading DECIMAL(10, 2) DEFAULT 0;

-- Step 3: Add previous_reading column
-- Copy and run this third
ALTER TABLE billing ADD COLUMN previous_reading DECIMAL(10, 2) DEFAULT 0;

-- Step 4: Add consumption column
-- Copy and run this fourth
ALTER TABLE billing ADD COLUMN consumption DECIMAL(10, 2) DEFAULT 0;

-- Step 5: Update the sample data
-- Copy and run this fifth
UPDATE billing SET 
    present_reading = 2027.00,
    previous_reading = 2016.00,
    consumption = 11.00,
    amount = 275.00
WHERE bill_id = 'BL001';

UPDATE billing SET 
    present_reading = 2145.00,
    previous_reading = 2120.00,
    consumption = 25.00,
    amount = 625.00
WHERE bill_id = 'BL002';

UPDATE billing SET 
    present_reading = 1950.00,
    previous_reading = 1918.00,
    consumption = 32.00,
    amount = 960.00
WHERE bill_id = 'BL003';

UPDATE billing SET 
    present_reading = 1725.00,
    previous_reading = 1708.00,
    consumption = 17.00,
    amount = 425.00
WHERE bill_id = 'BL004';

UPDATE billing SET 
    present_reading = 2380.00,
    previous_reading = 2337.00,
    consumption = 43.00,
    amount = 1290.00
WHERE bill_id = 'BL005';

-- Step 6: Verify the update
SELECT * FROM billing;
