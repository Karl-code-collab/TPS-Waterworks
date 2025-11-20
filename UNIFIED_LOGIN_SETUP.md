# Database Update Instructions - Unified Login System

## Overview
This update adds unified login capability, allowing both staff and customers to login through a single interface. The system automatically determines user type based on the database role.

## Changes Made

### 1. Database Schema Updates

#### Customers Table
Added two new fields to support customer login:
- `email` - VARCHAR(100) UNIQUE - Customer email address
- `password` - VARCHAR(255) - Hashed password

### 2. Login System Changes

#### Single Login Interface
- Removed separate customer and staff login buttons
- Unified login form accepts:
  - **Email** (for both staff and customers)
  - **Customer ID** (e.g., CS001 for customers)
- System automatically detects user type and redirects accordingly

#### Role-Based Routing
- **Customers** → Redirected to `/customer/dashboard.html`
- **Staff/Admin/Collector** → Redirected to `/admin/dashboard.html`

## Installation Steps

### Step 1: Update Database Schema

You have **two options**:

#### Option A: Fresh Installation (Recommended for new setups)
1. Drop existing database if needed: `DROP DATABASE IF EXISTS tps_waterworks;`
2. Import the updated schema:
   ```sql
   mysql -u root -p < database/schema.sql
   ```

#### Option B: Update Existing Database (For existing installations)
1. Run the update script:
   ```sql
   mysql -u root -p tps_waterworks < database/update_customer_login.sql
   ```

### Step 2: Verify Database Changes

Login to phpMyAdmin or MySQL and check:

```sql
USE tps_waterworks;
DESCRIBE customers;
```

You should see:
- `email` column (VARCHAR(100), UNIQUE)
- `password` column (VARCHAR(255))

### Step 3: Test Login

#### Test Accounts

**Staff/Admin:**
- Email: `maria.torres@clrw.gov.ph`
- Password: `password123`
- Role: Administrator
- Redirects to: Admin Dashboard

**Customer:**
- Option 1: Email: `maria.santos@customer.clrw.gov.ph`
- Option 2: Customer ID: `CS001`
- Password: `password123`
- Role: Customer
- Redirects to: Customer Dashboard

### Step 4: Access the System

1. Open: `http://localhost/TPS Water Works/landing.html`
2. Click "Login" button in navigation
3. Enter credentials (email or customer ID + password)
4. System will automatically redirect based on role

## Updated File Locations

### Modified Files:
- `/landing.html` - Updated with single login button
- `/shared/js/landing.js` - Unified login handler
- `/shared/api/auth.php` - Role-based authentication
- `/database/schema.sql` - Updated customer table structure
- `/database/update_customer_login.sql` - Migration script

## Demo Credentials

### Staff Accounts:
| Name | Email | Role | Password |
|------|-------|------|----------|
| Maria Torres | maria.torres@clrw.gov.ph | Administrator | password123 |
| John Santos | john.santos@clrw.gov.ph | Staff | password123 |
| Rosa Mercado | rosa.mercado@clrw.gov.ph | Collector | password123 |

### Customer Accounts:
| Customer ID | Name | Email | Password |
|-------------|------|-------|----------|
| CS001 | Maria Santos | maria.santos@customer.clrw.gov.ph | password123 |
| CS002 | Juan Dela Cruz | juan.delacruz@customer.clrw.gov.ph | password123 |
| CS003 | Rosa Garcia | rosa.garcia@customer.clrw.gov.ph | password123 |

## How It Works

### Login Flow:

1. **User enters credentials:**
   - Email or Customer ID
   - Password

2. **System checks:**
   - Is it an email? 
     - Yes → Check `users` table (staff)
     - If not found → Check `customers` table
   - Is it a Customer ID (e.g., CS001)?
     - Yes → Check `customers` table

3. **Verify credentials:**
   - Check password
   - Verify account status (Active)

4. **Route based on role:**
   - Role = "Customer" → Customer Dashboard
   - Role = "Administrator/Staff/Collector" → Admin Dashboard

## Troubleshooting

### Issue: "Invalid credentials" error
**Solution:** Ensure database has been updated with email and password fields

### Issue: Can't login with Customer ID
**Solution:** Use exact customer ID (case-sensitive): CS001, CS002, etc.

### Issue: Redirects to wrong dashboard
**Solution:** Check user role in database:
```sql
SELECT customer_id, name, email, 'Customer' as role FROM customers WHERE customer_id = 'CS001';
SELECT user_id, name, email, role FROM users WHERE email = 'maria.torres@clrw.gov.ph';
```

### Issue: Footer links not working
**Solution:** Links updated to use single login modal. Click "Login" in footer to access login form.

## Security Notes

⚠️ **Important for Production:**

1. **Password Hashing:** Currently using demo password. In production:
   ```php
   $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
   ```

2. **Email Validation:** Add proper email validation and verification

3. **Rate Limiting:** Implement login attempt limiting

4. **HTTPS:** Use HTTPS in production

5. **Session Security:** Configure secure session settings

## Benefits

✅ **Unified Experience** - Single login page for all users
✅ **Automatic Routing** - System determines user type automatically  
✅ **Better UX** - No confusion about which login to use
✅ **Easier Maintenance** - One login system to manage
✅ **Role-Based Access** - Proper separation based on database roles

---

**Update Date:** November 13, 2025  
**Version:** 2.1  
**Status:** ✅ Ready for Testing
