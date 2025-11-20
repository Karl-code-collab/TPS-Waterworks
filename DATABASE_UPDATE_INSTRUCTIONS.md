# Database Update Instructions

## To fix the billing table columns:

1. Open **phpMyAdmin** (http://localhost/phpmyadmin)

2. Select the **`tps_waterworks`** database

3. Click on the **SQL** tab

4. Copy and paste the contents of `database/update_billing_schema.sql`

5. Click **Go** to execute the script

This will:
- Add the new columns: `billing_month`, `present_reading`, `previous_reading`, `consumption`
- Update existing billing records with proper values
- Fix the "undefined" issue in the billing table

## Alternative: Quick Fix

If you prefer to recreate the database from scratch:

1. Drop the existing database
2. Run the updated `database/schema.sql` file

---

After updating the database, refresh your billing page and the columns should display correctly!
