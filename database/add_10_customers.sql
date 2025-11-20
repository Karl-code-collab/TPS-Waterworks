-- =====================================================
-- ADD 10 REALISTIC CUSTOMERS TO TPS WATERWORKS
-- =====================================================
-- This creates 10 customer accounts with realistic data
-- Default password for all customers: password123
-- =====================================================
-- BILLING CYCLE EXPLANATION:
-- Each customer has different meter reading dates throughout the month
-- This creates realistic "Next Due Date" in staff dashboard
-- Some customers need November bills generated (staff task)
-- Some have pending payment status (waiting for verification)
-- =====================================================

USE tps_waterworks;

-- =====================================================
-- STEP 0: ADD MISSING COLUMNS TO CUSTOMERS TABLE
-- =====================================================

-- Add meter_number and installation_date columns if they don't exist
ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS meter_number VARCHAR(50),
ADD COLUMN IF NOT EXISTS installation_date DATE,
ADD COLUMN IF NOT EXISTS meter_type VARCHAR(50) DEFAULT 'Residential';

-- =====================================================
-- STEP 0.5: CLEAR ANY EXISTING TEST DATA (CS001-CS010)
-- =====================================================

-- Disable foreign key checks temporarily
SET FOREIGN_KEY_CHECKS = 0;

-- Delete existing test customer data if any
DELETE FROM notifications WHERE customer_id IN ('CS001', 'CS002', 'CS003', 'CS004', 'CS005', 'CS006', 'CS007', 'CS008', 'CS009', 'CS010');
DELETE FROM water_consumption WHERE customer_id IN ('CS001', 'CS002', 'CS003', 'CS004', 'CS005', 'CS006', 'CS007', 'CS008', 'CS009', 'CS010');
DELETE FROM transactions WHERE customer_id IN ('CS001', 'CS002', 'CS003', 'CS004', 'CS005', 'CS006', 'CS007', 'CS008', 'CS009', 'CS010');
DELETE FROM billing WHERE customer_id IN ('CS001', 'CS002', 'CS003', 'CS004', 'CS005', 'CS006', 'CS007', 'CS008', 'CS009', 'CS010');
DELETE FROM customers WHERE customer_id IN ('CS001', 'CS002', 'CS003', 'CS004', 'CS005', 'CS006', 'CS007', 'CS008', 'CS009', 'CS010');

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- STEP 1: CREATE 10 CUSTOMER ACCOUNTS
-- =====================================================

INSERT INTO customers (customer_id, name, address, contact, email, password, status, balance, meter_number, installation_date, created_at) VALUES
-- Reading cycle: 5th of each month (next due: Dec 5)
('CS001', 'Maria Santos', 'Brgy. Poblacion, Conde Labak', '09171234567', 'maria.santos@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 0.00, 'MTR-001-2024', '2024-01-05', '2024-01-05 08:30:00'),

-- Reading cycle: 8th of each month (next due: Dec 8)
('CS002', 'Juan Dela Cruz', 'Brgy. Malabon, Conde Labak', '09182345678', 'juan.delacruz@yahoo.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 0.00, 'MTR-002-2024', '2024-02-08', '2024-02-08 10:15:00'),

-- Reading cycle: 10th of each month (next due: Dec 10)
('CS003', 'Rosa Garcia', 'Brgy. Tala, Conde Labak', '09193456789', 'rosa.garcia@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 0.00, 'MTR-003-2024', '2024-03-10', '2024-03-10 09:45:00'),

-- Reading cycle: 12th of each month (has pending bill, next due: Dec 12)
('CS004', 'Pedro Reyes', 'Brgy. Bulacao, Conde Labak', '09204567890', 'pedro.reyes@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 225.00, 'MTR-004-2024', '2024-04-12', '2024-04-12 11:20:00'),

-- Reading cycle: 15th of each month (waiting for Nov bill, next due: Nov 15 - OVERDUE for billing)
('CS005', 'Ana Mercado', 'Brgy. Poblacion, Conde Labak', '09215678901', 'ana.mercado@yahoo.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 0.00, 'MTR-005-2024', '2024-05-15', '2024-05-15 14:30:00'),

-- Reading cycle: 18th of each month (next due: Dec 18)
('CS006', 'Luis Fernandez', 'Brgy. Malabon, Conde Labak', '09226789012', 'luis.fernandez@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 320.00, 'MTR-006-2024', '2024-06-18', '2024-06-18 16:00:00'),

-- Reading cycle: 20th of each month (has overdue bills, next due: Nov 20 - OVERDUE)
('CS007', 'Carmen Lopez', 'Brgy. Tala, Conde Labak', '09237890123', 'carmen.lopez@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Overdue', 550.00, 'MTR-007-2024', '2024-07-20', '2024-07-20 08:45:00'),

-- Reading cycle: 22nd of each month (next due: Dec 22)
('CS008', 'Roberto Cruz', 'Brgy. Bulacao, Conde Labak', '09248901234', 'roberto.cruz@yahoo.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Overdue', 675.00, 'MTR-008-2024', '2024-08-22', '2024-08-22 10:30:00'),

-- Reading cycle: 25th of each month (next due: Dec 25)
('CS009', 'Elena Ramos', 'Brgy. Poblacion, Conde Labak', '09259012345', 'elena.ramos@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 225.00, 'MTR-009-2025', '2025-10-25', '2025-10-25 09:00:00'),

-- Reading cycle: 28th of each month (next due: Nov 28)
('CS010', 'Miguel Torres', 'Brgy. Malabon, Conde Labak', '09260123456', 'miguel.torres@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 0.00, 'MTR-010-2025', '2025-10-28', '2025-10-28 13:15:00');

-- =====================================================
-- STEP 2: CREATE BILLING RECORDS FOR EACH CUSTOMER
-- =====================================================

-- CS001 - Maria Santos (Reading: 5th, Last: Nov 5, Next: Dec 5)
-- Status: All paid, ready for next month's billing
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL001', 'CS001', 'October 2025', 1025.50, 1015.00, 10.50, 238.00, '2025-10-25', 'Paid', '2025-10-05 09:00:00'),
('BL002', 'CS001', 'November 2025', 1035.00, 1025.50, 9.50, 213.00, '2025-11-25', 'Paid', '2025-11-05 09:00:00');

-- CS002 - Juan Dela Cruz (Reading: 8th, Last: Nov 8, Next: Dec 8)
-- Status: All paid, ready for next month's billing
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL003', 'CS002', 'October 2025', 2145.00, 2128.00, 17.00, 425.00, '2025-10-28', 'Paid', '2025-10-08 10:00:00'),
('BL004', 'CS002', 'November 2025', 2160.00, 2145.00, 15.00, 375.00, '2025-11-28', 'Paid', '2025-11-08 10:00:00');

-- CS003 - Rosa Garcia (Reading: 10th, Last: Nov 10, Next: Dec 10)
-- Status: All paid, ready for next month's billing
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL005', 'CS003', 'October 2025', 1850.00, 1838.00, 12.00, 300.00, '2025-10-30', 'Paid', '2025-10-10 08:30:00'),
('BL006', 'CS003', 'November 2025', 1863.00, 1850.00, 13.00, 325.00, '2025-11-30', 'Paid', '2025-11-10 08:30:00');

-- CS004 - Pedro Reyes (Reading: 12th, Last: Nov 12, Next: Dec 12)
-- Status: November bill still PENDING payment
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL007', 'CS004', 'October 2025', 1620.00, 1611.00, 9.00, 225.00, '2025-11-01', 'Paid', '2025-10-12 09:15:00'),
('BL008', 'CS004', 'November 2025', 1629.00, 1620.00, 9.00, 225.00, '2025-12-02', 'Pending', '2025-11-12 09:15:00');

-- CS005 - Ana Mercado (Reading: 15th, Last: Oct 15, Next: Nov 15 - STAFF NEEDS TO GENERATE BILL!)
-- Status: Staff hasn't created November bill yet (shows as overdue task in staff dashboard)
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL009', 'CS005', 'September 2025', 2258.00, 2247.00, 11.00, 275.00, '2025-10-05', 'Paid', '2025-09-15 11:00:00'),
('BL010', 'CS005', 'October 2025', 2269.00, 2258.00, 11.00, 275.00, '2025-11-05', 'Paid', '2025-10-15 11:00:00');
-- November billing NOT created yet - staff task!

-- CS006 - Luis Fernandez (Reading: 18th, Last: Nov 18 (TODAY), Next: Dec 18)
-- Status: November bill just created today, pending payment
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL011', 'CS006', 'October 2025', 1755.00, 1742.00, 13.00, 325.00, '2025-11-08', 'Paid', '2025-10-18 14:00:00'),
('BL012', 'CS006', 'November 2025', 1768.00, 1755.00, 13.00, 320.00, '2025-12-08', 'Pending', '2025-11-18 14:00:00');

-- CS007 - Carmen Lopez (Reading: 20th, Last: Oct 20, Next: Nov 20 - OVERDUE!)
-- Status: Staff hasn't done November reading yet (2 days overdue)
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL013', 'CS007', 'September 2025', 1920.00, 1910.00, 10.00, 250.00, '2025-10-10', 'Paid', '2025-09-20 10:30:00'),
('BL014', 'CS007', 'October 2025', 1932.00, 1920.00, 12.00, 275.00, '2025-11-10', 'Overdue', '2025-10-20 10:30:00');
-- November billing NOT created yet - OVERDUE task for staff!

-- CS008 - Roberto Cruz (Reading: 22nd, Last: Oct 22, Next: Nov 22 - UPCOMING!)
-- Status: Has unpaid bills, November reading not done yet
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL015', 'CS008', 'August 2025', 2450.00, 2438.00, 12.00, 300.00, '2025-09-12', 'Paid', '2025-08-22 13:00:00'),
('BL016', 'CS008', 'September 2025', 2465.00, 2450.00, 15.00, 375.00, '2025-10-12', 'Overdue', '2025-09-22 13:00:00'),
('BL017', 'CS008', 'October 2025', 2477.00, 2465.00, 12.00, 300.00, '2025-11-12', 'Overdue', '2025-10-22 13:00:00');
-- November billing will be due on Nov 22

-- CS009 - Elena Ramos (Reading: 25th, Last: Oct 25, Next: Nov 25 - UPCOMING!)
-- Status: New customer, first bill pending
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL018', 'CS009', 'October 2025', 1009.00, 1000.00, 9.00, 225.00, '2025-11-14', 'Pending', '2025-10-25 15:00:00');
-- November billing will be due on Nov 25

-- CS010 - Miguel Torres (Reading: 28th, Last: Oct 28, Next: Nov 28 - UPCOMING!)
-- Status: New customer, first bill already paid
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status, created_at) VALUES
('BL019', 'CS010', 'October 2025', 1010.00, 1000.00, 10.00, 250.00, '2025-11-17', 'Paid', '2025-10-28 16:00:00');
-- November billing will be due on Nov 28

-- =====================================================
-- STEP 3: CREATE TRANSACTION HISTORY
-- =====================================================

-- CS001 - Maria Santos (All paid via Cash)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, date_time, created_at) VALUES
('TXN001', 'CS001', 'Payment', 238.00, 'Cash', 'BL001', 'Verified', '2025-10-22 10:30:00', '2025-10-22 10:30:00'),
('TXN002', 'CS001', 'Payment', 213.00, 'Cash', 'BL002', 'Verified', '2025-11-22 14:20:00', '2025-11-22 14:20:00');

-- CS002 - Juan Dela Cruz (October: Cash, November: GCash with pending verification)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, proof_of_payment, date_time, created_at) VALUES
('TXN003', 'CS002', 'Payment', 425.00, 'Cash', 'BL003', 'Verified', NULL, '2025-10-25 09:15:00', '2025-10-25 09:15:00'),
('TXN004', 'CS002', 'Payment', 375.00, 'GCash', 'BL004', 'Pending', 'uploads/payment_proofs/proof_691c0d1a7701a_1763446042.jpg', '2025-11-17 11:45:00', '2025-11-17 11:45:00');

-- CS003 - Rosa Garcia (October: Bank Transfer verified, November: GCash verified)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, proof_of_payment, date_time, created_at) VALUES
('TXN005', 'CS003', 'Payment', 300.00, 'Bank Transfer', 'BL005', 'Verified', NULL, '2025-10-27 13:30:00', '2025-10-27 13:30:00'),
('TXN006', 'CS003', 'Payment', 325.00, 'GCash', 'BL006', 'Verified', NULL, '2025-11-27 10:00:00', '2025-11-27 10:00:00');

-- CS004 - Pedro Reyes (October paid, November has PENDING GCash payment waiting for admin verification)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, proof_of_payment, date_time, created_at) VALUES
('TXN007', 'CS004', 'Payment', 225.00, 'Cash', 'BL007', 'Verified', NULL, '2025-10-30 15:20:00', '2025-10-30 15:20:00'),
('TXN008', 'CS004', 'Payment', 225.00, 'GCash', 'BL008', 'Pending', 'uploads/payment_proofs/proof_691c0d1a7701a_1763446042.jpg', '2025-11-18 08:30:00', '2025-11-18 08:30:00');

-- CS005 - Ana Mercado (All paid, no November bill yet)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, date_time, created_at) VALUES
('TXN009', 'CS005', 'Payment', 275.00, 'Cash', 'BL009', 'Verified', '2025-09-30 12:10:00', '2025-09-30 12:10:00'),
('TXN010', 'CS005', 'Payment', 275.00, 'Cash', 'BL010', 'Verified', '2025-11-02 16:00:00', '2025-11-02 16:00:00');

-- CS006 - Luis Fernandez (October paid, November has PENDING Bank Transfer waiting verification)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, proof_of_payment, date_time, created_at) VALUES
('TXN011', 'CS006', 'Payment', 325.00, 'Cash', 'BL011', 'Verified', NULL, '2025-11-05 16:30:00', '2025-11-05 16:30:00'),
('TXN012', 'CS006', 'Payment', 320.00, 'Bank Transfer', 'BL012', 'Pending', 'uploads/payment_proofs/proof_691c0d1a7701a_1763446042.jpg', '2025-11-18 09:00:00', '2025-11-18 09:00:00');

-- CS007 - Carmen Lopez (Only September paid, October overdue - NO PAYMENT YET)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, date_time, created_at) VALUES
('TXN013', 'CS007', 'Payment', 250.00, 'Cash', 'BL013', 'Verified', '2025-10-08 11:00:00', '2025-10-08 11:00:00');

-- CS008 - Roberto Cruz (Only August paid, Sept & Oct overdue - NO PAYMENT YET)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, date_time, created_at) VALUES
('TXN014', 'CS008', 'Payment', 300.00, 'Cash', 'BL015', 'Verified', '2025-09-10 14:45:00', '2025-09-10 14:45:00');

-- CS009 - Elena Ramos (First bill - PENDING GCash payment waiting for verification)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, proof_of_payment, date_time, created_at) VALUES
('TXN015', 'CS009', 'Payment', 225.00, 'GCash', 'BL018', 'Pending', 'uploads/payment_proofs/proof_691c0d1a7701a_1763446042.jpg', '2025-11-13 10:00:00', '2025-11-13 10:00:00');

-- CS010 - Miguel Torres (First bill paid via Cash)
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, payment_status, date_time, created_at) VALUES
('TXN016', 'CS010', 'Payment', 250.00, 'Cash', 'BL019', 'Verified', '2025-11-15 13:00:00', '2025-11-15 13:00:00');

-- =====================================================
-- STEP 4: CREATE WATER CONSUMPTION RECORDS
-- =====================================================
-- These match the billing cycles for each customer

INSERT INTO water_consumption (customer_id, reading_date, previous_reading, current_reading, consumption, created_at) VALUES
-- CS001 - Maria Santos (Reading: 5th of each month)
('CS001', '2025-10-05', 1015.00, 1025.50, 10.50, '2025-10-05 09:00:00'),
('CS001', '2025-11-05', 1025.50, 1035.00, 9.50, '2025-11-05 09:00:00'),

-- CS002 - Juan Dela Cruz (Reading: 8th of each month)
('CS002', '2025-10-08', 2128.00, 2145.00, 17.00, '2025-10-08 10:00:00'),
('CS002', '2025-11-08', 2145.00, 2160.00, 15.00, '2025-11-08 10:00:00'),

-- CS003 - Rosa Garcia (Reading: 10th of each month)
('CS003', '2025-10-10', 1838.00, 1850.00, 12.00, '2025-10-10 08:30:00'),
('CS003', '2025-11-10', 1850.00, 1863.00, 13.00, '2025-11-10 08:30:00'),

-- CS004 - Pedro Reyes (Reading: 12th of each month)
('CS004', '2025-10-12', 1611.00, 1620.00, 9.00, '2025-10-12 09:15:00'),
('CS004', '2025-11-12', 1620.00, 1629.00, 9.00, '2025-11-12 09:15:00'),

-- CS005 - Ana Mercado (Reading: 15th, LAST was Oct 15 - November NOT done yet!)
('CS005', '2025-09-15', 2247.00, 2258.00, 11.00, '2025-09-15 11:00:00'),
('CS005', '2025-10-15', 2258.00, 2269.00, 11.00, '2025-10-15 11:00:00'),

-- CS006 - Luis Fernandez (Reading: 18th, TODAY is Nov 18)
('CS006', '2025-10-18', 1742.00, 1755.00, 13.00, '2025-10-18 14:00:00'),
('CS006', '2025-11-18', 1755.00, 1768.00, 13.00, '2025-11-18 14:00:00'),

-- CS007 - Carmen Lopez (Reading: 20th, LAST was Oct 20 - November OVERDUE!)
('CS007', '2025-09-20', 1910.00, 1920.00, 10.00, '2025-09-20 10:30:00'),
('CS007', '2025-10-20', 1920.00, 1932.00, 12.00, '2025-10-20 10:30:00'),

-- CS008 - Roberto Cruz (Reading: 22nd, November reading upcoming Nov 22)
('CS008', '2025-08-22', 2438.00, 2450.00, 12.00, '2025-08-22 13:00:00'),
('CS008', '2025-09-22', 2450.00, 2465.00, 15.00, '2025-09-22 13:00:00'),
('CS008', '2025-10-22', 2465.00, 2477.00, 12.00, '2025-10-22 13:00:00'),

-- CS009 - Elena Ramos (Reading: 25th, November reading upcoming Nov 25)
('CS009', '2025-10-25', 1000.00, 1009.00, 9.00, '2025-10-25 15:00:00'),

-- CS010 - Miguel Torres (Reading: 28th, November reading upcoming Nov 28)
('CS010', '2025-10-28', 1000.00, 1010.00, 10.00, '2025-10-28 16:00:00');

-- =====================================================
-- STEP 5: CREATE NOTIFICATIONS
-- =====================================================

INSERT INTO notifications (customer_id, type, message, amount, status, created_at) VALUES
-- CUSTOMER NOTIFICATIONS: Overdue payment reminders (these are FOR customers, not admin)
('CS007', 'Overdue', 'Payment overdue for October 2025. Bill ID: BL014. Please settle your account to avoid service disconnection.', 275.00, 'Pending', '2025-11-11 08:00:00'),
('CS008', 'Overdue', 'Payment overdue for September 2025. Bill ID: BL016. Please settle immediately.', 375.00, 'Pending', '2025-10-13 08:00:00'),
('CS008', 'Overdue', 'Payment overdue for October 2025. Bill ID: BL017. Your total outstanding balance is ₱675.00.', 300.00, 'Pending', '2025-11-13 08:00:00'),

-- CUSTOMER NOTIFICATIONS: Bill due reminders (these are FOR customers, not admin)
('CS004', 'Bill Due', 'Your November 2025 water bill is due on Dec 2, 2025. Amount: ₱225.00. Bill ID: BL008', 225.00, 'Pending', '2025-11-30 08:00:00'),
('CS006', 'Bill Due', 'Your November 2025 water bill is due on Dec 8, 2025. Amount: ₱320.00. Bill ID: BL012', 320.00, 'Pending', '2025-12-06 08:00:00'),
('CS009', 'Bill Due', 'Your October 2025 water bill is due on Nov 14, 2025. Amount: ₱225.00. Bill ID: BL018', 225.00, 'Pending', '2025-11-12 08:00:00'),

-- ADMIN NOTIFICATIONS ONLY: Payment verification requests (ONLY these should appear in admin notifications page)
('CS002', 'Payment Verification', 'New payment received from Juan Dela Cruz - Bill ID: BL004 - Amount: ₱375.00 via GCash. Transaction ID: TXN004. Please verify payment proof.', 375.00, 'Pending', '2025-11-17 11:45:00'),
('CS004', 'Payment Verification', 'New payment received from Pedro Reyes - Bill ID: BL008 - Amount: ₱225.00 via GCash. Transaction ID: TXN008. Please verify payment proof.', 225.00, 'Pending', '2025-11-18 08:30:00'),
('CS006', 'Payment Verification', 'New payment received from Luis Fernandez - Bill ID: BL012 - Amount: ₱320.00 via Bank Transfer. Transaction ID: TXN012. Please verify payment proof.', 320.00, 'Pending', '2025-11-18 09:00:00'),
('CS009', 'Payment Verification', 'New payment received from Elena Ramos - Bill ID: BL018 - Amount: ₱225.00 via GCash. Transaction ID: TXN015. Please verify payment proof.', 225.00, 'Pending', '2025-11-13 10:00:00');

-- =====================================================
-- VERIFICATION: Show created data
-- =====================================================

SELECT '=== CUSTOMERS CREATED ===' AS info;
SELECT customer_id, name, meter_number, status, balance, 
       DATE_FORMAT(installation_date, '%b %d, %Y') as installed
FROM customers ORDER BY customer_id;

SELECT '=== BILLING SUMMARY ===' AS info;
SELECT customer_id, COUNT(*) as bill_count, 
       SUM(CASE WHEN status = 'Paid' THEN 1 ELSE 0 END) as paid,
       SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
       SUM(CASE WHEN status = 'Overdue' THEN 1 ELSE 0 END) as overdue
FROM billing 
GROUP BY customer_id 
ORDER BY customer_id;

SELECT '=== NEXT METER READING SCHEDULE ===' AS info;
SELECT 
    c.customer_id,
    c.name,
    c.meter_number,
    MAX(wc.reading_date) as last_reading,
    DATE_ADD(MAX(wc.reading_date), INTERVAL 1 MONTH) as next_due,
    DATEDIFF(DATE_ADD(MAX(wc.reading_date), INTERVAL 1 MONTH), CURDATE()) as days_until_due,
    CASE
        WHEN DATEDIFF(DATE_ADD(MAX(wc.reading_date), INTERVAL 1 MONTH), CURDATE()) < 0 THEN 'OVERDUE'
        WHEN DATEDIFF(DATE_ADD(MAX(wc.reading_date), INTERVAL 1 MONTH), CURDATE()) <= 7 THEN 'THIS WEEK'
        ELSE 'UPCOMING'
    END as priority
FROM customers c
LEFT JOIN water_consumption wc ON c.customer_id = wc.customer_id
GROUP BY c.customer_id, c.name, c.meter_number
ORDER BY next_due;

SELECT '=== TRANSACTION SUMMARY ===' AS info;
SELECT 
    customer_id, 
    COUNT(*) as payment_count, 
    SUM(CASE WHEN payment_status = 'Verified' THEN amount ELSE 0 END) as verified_amount,
    SUM(CASE WHEN payment_status = 'Pending' THEN amount ELSE 0 END) as pending_amount,
    SUM(CASE WHEN payment_status = 'Pending' THEN 1 ELSE 0 END) as pending_count
FROM transactions 
WHERE type = 'Payment'
GROUP BY customer_id 
ORDER BY customer_id;

SELECT '=== PENDING PAYMENTS FOR ADMIN VERIFICATION ===' AS info;
SELECT 
    t.transaction_id,
    c.name as customer,
    t.amount,
    t.method,
    t.reference as bill_id,
    DATE_FORMAT(t.date_time, '%b %d, %Y %h:%i %p') as submitted,
    t.proof_of_payment
FROM transactions t
JOIN customers c ON t.customer_id = c.customer_id
WHERE t.payment_status = 'Pending'
ORDER BY t.date_time DESC;

SELECT '=== OVERALL STATISTICS ===' AS info;
SELECT 
    (SELECT COUNT(*) FROM customers) as total_customers,
    (SELECT COUNT(*) FROM billing) as total_bills,
    (SELECT COUNT(*) FROM transactions) as total_transactions,
    (SELECT COUNT(*) FROM transactions WHERE payment_status = 'Pending') as pending_verifications,
    (SELECT COUNT(*) FROM water_consumption) as total_readings,
    (SELECT COUNT(*) FROM notifications) as total_notifications;

SELECT '=== CUSTOMER STATUS BREAKDOWN ===' AS info;
SELECT 
    status,
    COUNT(*) as count,
    SUM(balance) as total_balance
FROM customers 
GROUP BY status;
