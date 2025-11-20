-- =====================================================
-- CLEANUP DATABASE - REMOVE ALL DATA EXCEPT 1 ADMIN & 1 STAFF
-- =====================================================
-- WARNING: This will permanently delete all customer data!
-- Make sure you have a backup before running this script!
-- =====================================================

USE tps_waterworks;

-- Disable foreign key checks temporarily
SET FOREIGN_KEY_CHECKS = 0;

-- =====================================================
-- STEP 1: DELETE ALL CUSTOMER-RELATED DATA
-- =====================================================

-- Delete all notifications
DELETE FROM notifications;

-- Delete all reports
DELETE FROM reports;

-- Delete all water consumption records
DELETE FROM water_consumption;

-- Delete all transactions
DELETE FROM transactions;

-- Delete all billing records
DELETE FROM billing;

-- Delete all customers
DELETE FROM customers;

-- =====================================================
-- STEP 2: KEEP ONLY 1 ADMIN AND 1 STAFF
-- =====================================================

-- Get the first Administrator and Staff IDs
SET @admin_id = (SELECT user_id FROM users WHERE role = 'Administrator' ORDER BY created_at ASC LIMIT 1);
SET @staff_id = (SELECT user_id FROM users WHERE role = 'Staff' ORDER BY created_at ASC LIMIT 1);

-- Delete all users except the selected admin and staff
DELETE FROM users 
WHERE user_id NOT IN (@admin_id, @staff_id);

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- VERIFICATION: Show remaining data
-- =====================================================

-- Show remaining users
SELECT '=== REMAINING USERS ===' AS info;
SELECT user_id, name, email, role, status, created_at FROM users ORDER BY role, created_at;

-- Show record counts for all tables
SELECT '=== TABLE RECORD COUNTS ===' AS info;
SELECT 'customers' AS table_name, COUNT(*) AS records FROM customers
UNION ALL
SELECT 'billing', COUNT(*) FROM billing
UNION ALL
SELECT 'transactions', COUNT(*) FROM transactions
UNION ALL
SELECT 'water_consumption', COUNT(*) FROM water_consumption
UNION ALL
SELECT 'notifications', COUNT(*) FROM notifications
UNION ALL
SELECT 'reports', COUNT(*) FROM reports
UNION ALL
SELECT 'users', COUNT(*) FROM users
ORDER BY table_name;

-- Show summary
SELECT '=== CLEANUP COMPLETE ===' AS info;
SELECT 
    CONCAT('Admin: ', (SELECT name FROM users WHERE user_id = @admin_id)) AS admin_user,
    CONCAT('Staff: ', (SELECT name FROM users WHERE user_id = @staff_id)) AS staff_user;
