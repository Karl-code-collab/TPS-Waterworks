# Transaction Status Update - Database Migration

## Overview
This update adds a `payment_status` column to the `transactions` table to track whether payments are:
- **Pending** - Awaiting admin verification (for payments with proof)
- **Verified** - Approved by admin (payment successful)
- **Rejected** - Rejected by admin (payment failed/invalid)

## What's Changed

### Database Changes
- Added `payment_status` column to `transactions` table
- Added indexes for better query performance

### Functionality Changes
1. **Payment Submission**
   - Payments with proof of payment → Status: `Pending`
   - Cash payments without proof → Status: `Verified`

2. **Payment Approval (Admin)**
   - Transaction status → `Verified`
   - Bill status → `Paid`
   - Customer receives approval notification

3. **Payment Rejection (Admin)**
   - Transaction status → `Rejected`
   - Bill status → `Pending` (reverted)
   - Customer balance → Restored (amount added back)
   - Customer receives rejection notification with reason

### UI Changes
- **Transactions Page**: New "Status" column showing payment verification status
  - ✓ Verified (green badge)
  - ✗ Rejected (red badge)
  - ⏳ Pending (yellow badge)

## Installation Steps

### Step 1: Run the SQL Migration
1. Open phpMyAdmin or MySQL command line
2. Select the `tps_waterworks` database
3. Run the migration file: `database/add_transaction_status.sql`

```sql
-- Or copy and paste this directly:
USE tps_waterworks;

ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS payment_status ENUM('Pending', 'Verified', 'Rejected') DEFAULT 'Pending' AFTER reference;

UPDATE transactions 
SET payment_status = 'Verified' 
WHERE payment_status IS NULL OR payment_status = 'Pending';

CREATE INDEX idx_payment_status ON transactions(payment_status);
CREATE INDEX idx_customer_payment_status ON transactions(customer_id, payment_status);
```

### Step 2: Clear Browser Cache
1. Hard refresh the admin pages (Ctrl + Shift + R)
2. Or clear browser cache completely

### Step 3: Test the System
1. **Customer Side**: Submit a payment with proof
2. **Admin Side**: 
   - Go to Notifications
   - Click "View & Verify Payment"
   - Test both "Approve" and "Reject" functions
3. **Check Transactions Page**: Verify status badges appear correctly

## How to Reject a Payment

1. Go to **Admin → Notifications**
2. Find payment notification with "⚠️ Needs Verification" badge
3. Click **"👁️ View & Verify Payment"** button
4. Review the payment details and proof
5. Click **"✗ Reject Payment"** button
6. Enter rejection reason (e.g., "Invalid reference number", "Amount mismatch")
7. Confirm rejection

### What Happens When Payment is Rejected:
- ✗ Transaction marked as "Rejected"
- ✗ Bill status reverted to "Pending"
- 💰 Customer balance restored (amount added back)
- 📧 Customer notified with rejection reason
- ⚠️ Customer can resubmit payment

## Benefits

✅ **Full Audit Trail**: All transactions remain in the database (not deleted)  
✅ **Clear Status Tracking**: Easy to see which payments are verified or rejected  
✅ **Reversible**: Rejected payments restore customer balance automatically  
✅ **Customer Notification**: Customers know why their payment was rejected  
✅ **Accountability**: Admin actions are tracked and visible

## Notes

- Old transactions (created before this update) are automatically set to "Verified"
- Rejected transactions stay in the database for audit purposes
- Customers must resubmit a new payment if rejected
- The system prevents double-payment by checking bill status

## Support

If you encounter any issues:
1. Check browser console (F12) for errors
2. Verify the database column was added successfully
3. Ensure you're using the latest version of the files
4. Clear browser cache and try again
