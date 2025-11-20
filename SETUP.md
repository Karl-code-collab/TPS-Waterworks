# Quick Setup Guide - TPS Water Works

## 🚀 Quick Start (5 Minutes)

### Step 1: Install XAMPP
1. Download XAMPP: https://www.apachefriends.org/download.html
2. Install with default settings
3. Start **Apache** and **MySQL** from XAMPP Control Panel

### Step 2: Copy Files
1. Copy this entire folder to: `C:\xampp\htdocs\`
2. Your path should be: `C:\xampp\htdocs\TPS Water Works\`

### Step 3: Create Database
1. Open: http://localhost/phpmyadmin
2. Click "New" → Name: `tps_waterworks` → Click "Create"
3. Select the database → Click "Import" tab
4. Browse to: `database/schema.sql` → Click "Go"
5. Wait for "Import successful" message

### Step 4: Launch Application
1. Open browser
2. Go to: http://localhost/TPS%20Water%20Works/
3. Login with:
   - **Email**: maria.torres@clrw.gov.ph
   - **Password**: password123

## ✅ You're Done!

## 🎨 Color Palette Used
- **#F8FAFC** - Primary (Light background)
- **#D9EAFD** - Secondary (Light blue)
- **#BCCCDC** - Accent (Medium blue-gray)
- **#9AA6B2** - Dark (Dark blue-gray)

## 📧 Test Accounts

| Role | Email | Password |
|------|-------|----------|
| Administrator | maria.torres@clrw.gov.ph | password123 |
| Staff | john.santos@clrw.gov.ph | password123 |
| Collector | rosa.mercado@clrw.gov.ph | password123 |

## 🔧 Troubleshooting

### Can't access the site?
- Make sure Apache is running in XAMPP
- Check URL: http://localhost/TPS%20Water%20Works/

### Database error?
- Make sure MySQL is running in XAMPP
- Verify database name is `tps_waterworks`
- Check `api/config.php` for correct credentials

### Blank page?
- Check if PHP is working: http://localhost/
- Enable error reporting in XAMPP
- Check browser console for JavaScript errors

## 📁 Important Files

- **index.html** - Login page (start here)
- **dashboard.html** - Main dashboard
- **api/config.php** - Database settings
- **database/schema.sql** - Database structure + sample data

## 🎯 Features to Try

1. **Login** → Use admin credentials
2. **Dashboard** → View analytics and charts
3. **Customers** → Search and add customers
4. **Billing** → View bills and payments
5. **Transactions** → See all financial transactions
6. **Reports** → Filter by type
7. **Notifications** → View reminders
8. **Access Control** → Manage users and roles

## 💡 Tips

- The system has sample data already loaded
- All pages are fully functional with the backend
- Charts update based on actual database data
- Mobile responsive design included

## 📞 Need Help?

1. Check README.md for detailed documentation
2. Review database schema in `database/schema.sql`
3. Check API endpoints in `api/` folder
4. Inspect browser console for errors

---

**Enjoy using the Transaction Processing System!** 🎉
