-- Fix Customer Balance Logic
-- This script fixes the customer balance issue where GCash/Bank Transfer payments
-- incorrectly deducted from customer balance instead of being treated as external payments.
--
-- IMPORTANT: Run this ONLY if you have customers with negative or incorrect balances
-- due to GCash/Bank Transfer payments.
--
-- The correct logic is:
-- - Cash payments: Deduct from customer balance (payment from account)
-- - GCash/Bank Transfer: DO NOT deduct from balance (external payment)
--
-- This script will recalculate all customer balances based on:
-- 1. Initial balance (from billing records with status 'Pending' or 'Overdue')
-- 2. Subtract verified cash payments ONLY
-- 3. Add billing transactions

-- WARNING: Backup your database before running this script!

-- Temporary: Display current customer balances
SELECT 
    customer_id,
    name,
    balance as current_balance,
    status
FROM customers
ORDER BY customer_id;

-- Calculate correct balances
-- Step 1: Reset all customer balances to 0
UPDATE customers SET balance = 0.00;

-- Step 2: Add all pending/overdue bills to customer balance
UPDATE customers c
SET balance = COALESCE((
    SELECT SUM(amount)
    FROM billing b
    WHERE b.customer_id = c.customer_id
    AND b.status IN ('Pending', 'Overdue')
), 0.00);

-- Step 3: Subtract ONLY verified cash payments from balance
UPDATE customers c
SET balance = balance - COALESCE((
    SELECT SUM(t.amount)
    FROM transactions t
    WHERE t.customer_id = c.customer_id
    AND t.type = 'Payment'
    AND t.method = 'Cash'
    AND (t.payment_status = 'Verified' OR t.payment_status IS NULL)
), 0.00);

-- Display updated balances
SELECT 
    customer_id,
    name,
    balance as corrected_balance,
    status
FROM customers
ORDER BY customer_id;

-- Summary report
SELECT 
    'Total Customers' as metric,
    COUNT(*) as count
FROM customers
UNION ALL
SELECT 
    'Customers with Outstanding Balance',
    COUNT(*)
FROM customers
WHERE balance > 0
UNION ALL
SELECT 
    'Customers with Negative Balance (ERROR)',
    COUNT(*)
FROM customers
WHERE balance < 0;

-- If you see any negative balances, investigate those customers manually:
-- SELECT * FROM customers WHERE balance < 0;
-- SELECT * FROM transactions WHERE customer_id = 'CS###' ORDER BY date_time DESC;
-- SELECT * FROM billing WHERE customer_id = 'CS###' ORDER BY created_at DESC;
