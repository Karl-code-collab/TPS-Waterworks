# Payment Balance Logic Fix

## Problem Identified
Customer balance was showing negative values (e.g., -₱3,400) even when they paid via GCash/Bank Transfer instead of using their account balance.

### Root Cause
The payment processing logic in `transactions.php` was incorrectly deducting from customer balance for **ALL** payment types, including:
- ✅ Cash payments (CORRECT - should deduct from balance)
- ❌ GCash payments (WRONG - should NOT deduct from balance)
- ❌ Bank Transfer payments (WRONG - should NOT deduct from balance)

## Understanding Customer Balance

### What is "Customer Balance"?
The customer balance represents **money owed by the customer to the waterworks** for unpaid bills. It is NOT a wallet or account that customers can use to make payments.

### Payment Logic by Method

| Payment Method | Balance Behavior | Reason |
|---------------|------------------|--------|
| **Cash** | Deduct from balance | Customer pays in-person at office, reducing their debt |
| **GCash** | No change to balance | Customer pays externally via GCash (not from their account) |
| **Bank Transfer** | No change to balance | Customer pays externally via bank (not from their account) |

### Example Scenario

**Customer: Nicole**
- Outstanding Bill: ₱225.00
- Current Balance: ₱3,175.00 (total unpaid bills)

#### ❌ OLD (INCORRECT) BEHAVIOR:
```
Nicole pays ₱225 via GCash
→ System deducts ₱225 from balance
→ New Balance: ₱3,175 - ₱225 = ₱2,950 ❌ WRONG!
```
*The balance should represent unpaid bills, not reflect external payments until verified*

#### ✅ NEW (CORRECT) BEHAVIOR:
```
Nicole pays ₱225 via GCash
→ Bill status changes to "For Verification"
→ Balance remains: ₱3,175 (unchanged until admin verifies)

After admin verifies payment:
→ Bill status changes to "Paid"
→ Balance recalculated: ₱3,175 - ₱225 = ₱2,950 ✅ CORRECT!
```

## Files Modified

### 1. `shared/api/transactions.php`
**Changed:** Payment balance deduction logic

**Before:**
```php
if ($type === 'Payment') {
    $updateStmt = $conn->prepare("UPDATE customers SET balance = balance - ? WHERE customer_id = ?");
    $updateStmt->bind_param("ds", $amount, $customerId);
    $updateStmt->execute();
}
```

**After:**
```php
// Update customer balance ONLY for cash payments (not GCash/Bank Transfer)
if ($type === 'Payment' && $paymentMethod === 'Cash') {
    $updateStmt = $conn->prepare("UPDATE customers SET balance = balance - ? WHERE customer_id = ?");
    $updateStmt->bind_param("ds", $amount, $customerId);
    $updateStmt->execute();
}
```

### 2. `shared/api/notifications.php`
**Changed:** Payment rejection reversal logic

**Before:**
```php
// Reverse the customer balance (add back the amount that was deducted)
$amountStmt = $conn->prepare("SELECT amount FROM transactions WHERE transaction_id = ?");
// ... always reversed balance
```

**After:**
```php
// Reverse the customer balance ONLY for cash payments
$amountStmt = $conn->prepare("SELECT amount, method FROM transactions WHERE transaction_id = ?");
// ... only reverses if method === 'Cash'
```

## Database Migration Required

Run the following SQL script to fix existing customer balances:

```bash
mysql -u root -p tps_waterworks < database/fix_customer_balance.sql
```

This script will:
1. Reset all customer balances to 0
2. Recalculate balances from pending/overdue bills
3. Subtract ONLY verified cash payments
4. Display a summary report

## Testing Checklist

After applying the fix, test the following scenarios:

### ✅ Test 1: GCash Payment
1. Customer has outstanding balance of ₱1,000
2. Customer pays ₱500 via GCash with proof
3. **Expected:** Balance remains ₱1,000 (not ₱500)
4. Admin verifies payment
5. **Expected:** Balance becomes ₱500

### ✅ Test 2: Cash Payment
1. Customer has outstanding balance of ₱1,000
2. Customer selects "Pay via Cash" option
3. **Expected:** Balance remains ₱1,000 until cash is received
4. Staff records cash payment in system
5. **Expected:** Balance becomes ₱500

### ✅ Test 3: Payment Rejection
1. Customer pays ₱500 via GCash
2. Admin rejects payment
3. **Expected:** Balance remains unchanged (no reversal needed for GCash)

### ✅ Test 4: Cash Payment Rejection
1. Customer pays ₱500 via Cash
2. Balance changes to ₱500 immediately
3. Admin later finds error and rejects
4. **Expected:** Balance increases back to ₱1,000

## Summary

**Fixed Issue:** Negative customer balance when paying via GCash/Bank Transfer

**Root Cause:** System was treating all payments as cash payments and deducting from balance

**Solution:** 
- Only deduct balance for cash payments
- External payments (GCash/Bank) don't affect balance until verified
- Balance reversal on rejection only applies to cash payments

**Migration:** Run `database/fix_customer_balance.sql` to correct existing data

---

**Date Fixed:** November 18, 2025  
**Status:** ✅ Resolved
