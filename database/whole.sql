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
    payment_status ENUM('Pending', 'Verified', 'Rejected') DEFAULT 'Pending',
    proof_of_payment VARCHAR(255),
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