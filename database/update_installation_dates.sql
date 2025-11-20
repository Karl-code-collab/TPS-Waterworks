-- Update installation dates to show proper 1-month billing cycles
-- This sets installation dates to exactly 1 month before their last reading
-- For customers without readings, set to 1 month ago from today

USE tps_waterworks;

-- Update customers with existing readings
-- Set installation date to 1 month before their last reading
UPDATE customers c
SET installation_date = DATE_SUB(
    (SELECT MAX(created_at) FROM billing WHERE customer_id = c.customer_id),
    INTERVAL 1 MONTH
)
WHERE EXISTS (
    SELECT 1 FROM billing WHERE customer_id = c.customer_id
);

-- For customers without readings (Karl Matthew Marasigan and Karl Matthew)
-- Set installation date to 1 month ago, so they're due today
UPDATE customers 
SET installation_date = DATE_SUB(CURDATE(), INTERVAL 1 MONTH)
WHERE customer_id IN ('CS007', 'CS008');

-- Verify the updates
SELECT 
    customer_id,
    name,
    installation_date,
    (SELECT MAX(created_at) FROM billing WHERE customer_id = customers.customer_id) as last_reading_date,
    DATE_ADD(installation_date, INTERVAL 1 MONTH) as expected_due_date,
    DATEDIFF(
        DATE_FORMAT(
            CONCAT(
                YEAR(CURDATE()), '-',
                LPAD(MONTH(CURDATE()), 2, '0'), '-',
                LPAD(DAY(installation_date), 2, '0')
            ),
            '%Y-%m-%d'
        ),
        CURDATE()
    ) as days_until_due
FROM customers
WHERE status = 'Active'
ORDER BY customer_id;
