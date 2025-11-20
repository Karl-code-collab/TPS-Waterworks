-- Transaction Processing System Database Schema
-- Conde Labak Rural Waterworks

CREATE DATABASE IF NOT EXISTS tps_waterworks;
USE tps_waterworks;

-- Table: customers
CREATE TABLE customers (
    customer_id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    address VARCHAR(255) NOT NULL,
    contact VARCHAR(20),
    email VARCHAR(100) UNIQUE,
    password VARCHAR(255),
    status ENUM('Active', 'Overdue', 'Suspended') DEFAULT 'Active',
    balance DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Table: billing
CREATE TABLE billing (
    bill_id VARCHAR(10) PRIMARY KEY,
    customer_id VARCHAR(10) NOT NULL,
    billing_month VARCHAR(20) NOT NULL,
    present_reading DECIMAL(10, 2) NOT NULL,
    previous_reading DECIMAL(10, 2) NOT NULL,
    consumption DECIMAL(10, 2) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    due_date DATE NOT NULL,
    status ENUM('Paid', 'Pending', 'Overdue') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- Table: transactions
CREATE TABLE transactions (
    transaction_id VARCHAR(10) PRIMARY KEY,
    customer_id VARCHAR(10) NOT NULL,
    type ENUM('Payment', 'Billing', 'Refund', 'Adjustment') NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    method VARCHAR(50),
    reference VARCHAR(100),
    date_time DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- Table: water_consumption
CREATE TABLE water_consumption (
    consumption_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id VARCHAR(10) NOT NULL,
    reading_date DATE NOT NULL,
    previous_reading DECIMAL(10, 2),
    current_reading DECIMAL(10, 2),
    consumption DECIMAL(10, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- Table: users
CREATE TABLE users (
    user_id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('Administrator', 'Staff', 'Collector') NOT NULL,
    status ENUM('Active', 'Inactive') DEFAULT 'Active',
    last_login DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Table: notifications
CREATE TABLE notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id VARCHAR(10) NOT NULL,
    type ENUM('Payment Reminder', 'Overdue', 'Bill Due', 'System') NOT NULL,
    message TEXT NOT NULL,
    amount DECIMAL(10, 2),
    status ENUM('Pending', 'Sent', 'Completed') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- Table: reports
CREATE TABLE reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    report_name VARCHAR(255) NOT NULL,
    report_type ENUM('Collection', 'Usage', 'Receivables', 'Payment', 'Customer') NOT NULL,
    generated_date DATE NOT NULL,
    records_count INT,
    total_value DECIMAL(10, 2),
    status ENUM('Completed', 'Processing', 'Failed') DEFAULT 'Completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample users
INSERT INTO users (user_id, name, email, password, role, status, last_login) VALUES
('USR001', 'Admin - Maria Torres', 'maria.torres@clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrator', 'Active', '2024-11-15 10:30:00'),
('USR002', 'Staff - John Santos', 'john.santos@clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Staff', 'Active', '2024-11-14 02:15:00'),
('USR003', 'Collector - Rosa Mercado', 'rosa.mercado@clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Collector', 'Active', '2024-11-15 01:00:00'),
('USR004', 'Staff - Pedro Reyes', 'pedro.reyes@clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Staff', 'Inactive', '2024-10-20 09:00:00'),
('USR005', 'Collector - Ana Fernandez', 'ana.fernandez@clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Collector', 'Active', '2024-11-15 11:00:00');

-- Insert sample customers
INSERT INTO customers (customer_id, name, address, contact, email, password, status, balance) VALUES
('CS001', 'Maria Santos', 'Brgy. Poblacion, Conde Labak', '0917-234-5678', 'maria.santos@customer.clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 0.00),
('CS002', 'Juan Dela Cruz', 'Brgy. Malabon, Conde Labak', '0917-345-6789', 'juan.delacruz@customer.clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 1250.00),
('CS003', 'Rosa Garcia', 'Brgy. Tala, Conde Labak', '0917-456-7890', 'rosa.garcia@customer.clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Overdue', 3500.00),
('CS004', 'Pedro Reyes', 'Brgy. Bulacao, Conde Labak', '0917-567-8901', 'pedro.reyes@customer.clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 0.00),
('CS005', 'Ana Mercado', 'Brgy. Poblacion, Conde Labak', '0917-678-9012', 'ana.mercado@customer.clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Active', 875.00),
('CS006', 'Luis Fernandez', 'Brgy. Malabon, Conde Labak', '0917-789-0123', 'luis.fernandez@customer.clrw.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Suspended', 5200.00);

-- Insert sample billing records
INSERT INTO billing (bill_id, customer_id, billing_month, present_reading, previous_reading, consumption, amount, due_date, status) VALUES
('BL001', 'CS001', 'November 2024', 2027.00, 2016.00, 11.00, 238.00, '2024-11-20', 'Paid'),
('BL002', 'CS002', 'November 2024', 2145.00, 2120.00, 25.00, 250.00, '2024-11-20', 'Pending'),
('BL003', 'CS003', 'November 2024', 1950.00, 1918.00, 32.00, 320.00, '2024-11-20', 'Overdue'),
('BL004', 'CS004', 'November 2024', 1725.00, 1708.00, 17.00, 235.00, '2024-11-20', 'Paid'),
('BL005', 'CS005', 'November 2024', 2380.00, 2337.00, 43.00, 415.00, '2024-11-20', 'Pending');

-- Insert sample transactions
INSERT INTO transactions (transaction_id, customer_id, type, amount, method, reference, date_time) VALUES
('TXN001', 'CS001', 'Payment', 1450.00, 'Cash', 'BL001', '2024-11-15 10:30:00'),
('TXN002', 'CS004', 'Payment', 1650.00, 'Check', 'BL004', '2024-11-14 02:15:00'),
('TXN003', 'CS002', 'Billing', 2100.00, 'System', 'BL002', '2024-11-13 09:00:00'),
('TXN004', 'CS005', 'Refund', 500.00, 'Bank Transfer', 'REF001', '2024-11-12 03:45:00'),
('TXN005', 'CS006', 'Payment', 1200.00, 'Mobile Payment', 'BL003', '2024-11-11 11:20:00'),
('TXN006', 'CS003', 'Adjustment', -250.00, 'System', 'ADJ001', '2024-11-10 01:00:00');

-- Insert sample water consumption
INSERT INTO water_consumption (customer_id, reading_date, previous_reading, current_reading, consumption) VALUES
('CS001', '2024-11-01', 1250.50, 1265.75, 15.25),
('CS002', '2024-11-01', 2100.25, 2121.50, 21.25),
('CS003', '2024-11-01', 1875.00, 1893.75, 18.75),
('CS004', '2024-11-01', 1650.50, 1667.00, 16.50),
('CS005', '2024-11-01', 2300.00, 2323.00, 23.00);

-- Insert sample notifications
INSERT INTO notifications (customer_id, type, message, amount, status, created_at) VALUES
('CS003', 'Overdue', 'Payment overdue for 15 days', 3500.00, 'Pending', '2024-11-15 00:00:00'),
('CS002', 'Bill Due', 'Bill due in 2 days', 2100.00, 'Sent', '2024-11-18 00:00:00'),
('CS006', 'Overdue', 'Payment overdue for 8 days', 5200.00, 'Pending', '2024-11-12 00:00:00'),
('CS005', 'Bill Due', 'Bill due in 1 day', 2300.00, 'Sent', '2024-11-19 00:00:00'),
('CS001', 'System', 'Payment received successfully', 1450.00, 'Completed', '2024-11-15 00:00:00'),
('CS001', 'System', 'Monthly billing process completed', NULL, 'Completed', '2024-11-01 00:00:00');

-- Insert sample reports
INSERT INTO reports (report_name, report_type, generated_date, records_count, total_value, status) VALUES
('November 2024 Monthly Collection Report', 'Collection', '2024-11-30', 156, 42450.00, 'Completed'),
('Water Usage Trend Analysis - Q4 2024', 'Usage', '2024-11-28', 1284, 45230.00, 'Completed'),
('Outstanding Accounts - November 2024', 'Receivables', '2024-11-25', 47, 28450.00, 'Completed'),
('Payment Method Analysis - October 2024', 'Payment', '2024-10-31', 342, 38200.00, 'Completed'),
('Customer Activity Report - Q3 2024', 'Customer', '2024-09-30', 1284, NULL, 'Completed');
