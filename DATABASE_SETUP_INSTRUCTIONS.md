# Database Setup Instructions

## Quick Fix for Login Issue

The login is failing because the database needs to be set up. Follow these steps:

### Step 1: Import the Database Schema

1. Open **phpMyAdmin** in your browser: http://localhost/phpmyadmin
2. Click on "**New**" in the left sidebar to create a new database
3. Enter database name: `tps_waterworks`
4. Click "**Create**"

### Step 2: Import Schema File

1. Select the `tps_waterworks` database you just created
2. Click on the "**Import**" tab at the top
3. Click "**Choose File**" and select: `database/schema.sql`
4. Scroll down and click "**Go**"

### Step 3: Verify Import

After import, you should see these tables in the left sidebar:
- billing
- customers
- notifications
- reports
- transactions
- users
- water_consumption

### Step 4: Test Login

Now you can login with these credentials:

**Customer Login:**
- Account Number: `CS001`
- Password: `password`

**Admin/Staff Login:**
- Email: `maria.torres@clrw.gov.ph`
- Password: `password`

---

## Alternative: Run SQL Directly

If you prefer to use MySQL command line:

```bash
# Navigate to XAMPP MySQL bin directory
cd C:\xampp\mysql\bin

# Login to MySQL
mysql -u root

# Run these commands:
CREATE DATABASE IF NOT EXISTS tps_waterworks;
USE tps_waterworks;
SOURCE C:/xampp/htdocs/TPS Water Works/database/schema.sql;
```

---

## Demo Accounts

After importing the schema, these demo accounts will be available:

### Admin Users:
- maria.torres@clrw.gov.ph / password (Administrator)
- john.santos@clrw.gov.ph / password (Staff)
- rosa.mercado@clrw.gov.ph / password (Collector)

### Customer Users:
- CS001 / password (Maria Santos)
- CS002 / password (Juan Dela Cruz)
- CS003 / password (Rosa Garcia)
- CS004 / password (Pedro Reyes)
- CS005 / password (Ana Mercado)

All passwords are: **password**
