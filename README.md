# Transaction Processing System for Conde Labak Rural Waterworks

## Project Overview
A web-based transaction processing system designed to manage financial and service-related transactions for Conde Labak Rural Waterworks in Brgy. Conde Labak. This system replaces manual, paper-based processes with a centralized digital solution.

## Key Features
- **Customer Information Management** - Stores and organizes customer details for easy access
- **Billing and Payment Processing** - Automatically generates bills based on water consumption and records payments
- **Transaction Recording** - Logs all financial transactions in real-time for transparency
- **Report Generation** - Produces monthly reports on payments, unpaid bills, and water usage trends
- **User Access Control** - Role-based access for admin, staff, and collectors
- **Notification System** - Sends reminders for due or overdue payments
- **Interactive Data Dashboard** - Real-time analytics with charts and graphs

## Color Palette
- **Primary**: #F8FAFC (Light background)
- **Secondary**: #D9EAFD (Light blue)
- **Accent**: #BCCCDC (Medium blue-gray)
- **Dark**: #9AA6B2 (Dark blue-gray)

## Tech Stack
- **Frontend**: HTML5, CSS3, JavaScript
- **Backend**: PHP 7.4+
- **Database**: MySQL 8.0+
- **Charts**: Chart.js

## File Structure
```
TPS Water Works/
├── index.html              (Login page)
├── dashboard.html          (Main dashboard with analytics)
├── customers.html          (Customer management)
├── billing.html            (Billing and payment processing)
├── transactions.html       (Transaction recording)
├── reports.html            (Report generation)
├── notifications.html      (Notification system)
├── access-control.html     (User access management)
├── README.md              (This file)
├── css/
│   ├── main.css           (Main styles with color palette)
│   └── components.css     (Component-specific styles)
├── js/
│   ├── main.js            (Common functions and utilities)
│   ├── dashboard.js       (Dashboard functionality and charts)
│   ├── customers.js       (Customer management)
│   ├── billing.js         (Billing operations)
│   ├── transactions.js    (Transaction management)
│   ├── reports.js         (Report generation)
│   ├── notifications.js   (Notification management)
│   └── access-control.js  (User management)
├── api/
│   ├── config.php         (Database configuration)
│   ├── auth.php           (Authentication endpoints)
│   ├── customers.php      (Customer API)
│   ├── billing.php        (Billing API)
│   ├── transactions.php   (Transaction API)
│   ├── reports.php        (Reports API)
│   ├── notifications.php  (Notifications API)
│   └── users.php          (User management API)
└── database/
    └── schema.sql         (Database schema and sample data)
```

## Installation Instructions

### Prerequisites
- XAMPP, WAMP, or any local PHP/MySQL server
- PHP 7.4 or higher
- MySQL 8.0 or higher
- Modern web browser (Chrome, Firefox, Edge)

### Step-by-Step Setup

1. **Install Local Server**
   - Download and install XAMPP from https://www.apachefriends.org/
   - Start Apache and MySQL services

2. **Copy Project Files**
   - Copy the entire `TPS Water Works` folder to your web server directory
   - For XAMPP: `C:\xampp\htdocs\`
   - Final path should be: `C:\xampp\htdocs\TPS Water Works\`

3. **Create Database**
   - Open phpMyAdmin: http://localhost/phpmyadmin
   - Click "New" to create a new database
   - Name it: `tps_waterworks`
   - Click "Create"

4. **Import Database Schema**
   - Select the `tps_waterworks` database
   - Click "Import" tab
   - Choose file: `database/schema.sql`
   - Click "Go" to import
   - This will create all tables and insert sample data

5. **Configure Database Connection**
   - Open `api/config.php`
   - Update database credentials if needed:
     ```php
     define('DB_HOST', 'localhost');
     define('DB_USER', 'root');
     define('DB_PASS', '');  // Default is empty for XAMPP
     define('DB_NAME', 'tps_waterworks');
     ```

6. **Access the System**
   - Open your browser
   - Navigate to: `http://localhost/TPS%20Water%20Works/`
   - You should see the login page

## Default Login Credentials

### Administrator
- **Email**: maria.torres@clrw.gov.ph
- **Password**: password123
- **Permissions**: Full access to all features

### Staff
- **Email**: john.santos@clrw.gov.ph
- **Password**: password123
- **Permissions**: View customers, record transactions, generate reports

### Collector
- **Email**: rosa.mercado@clrw.gov.ph
- **Password**: password123
- **Permissions**: View customers, record payments, view bills

## System Features by Page

### 1. Dashboard
- Total Revenue display with percentage change
- Active Customers count
- Pending Bills tracking
- Water Usage (m³) statistics
- Monthly Revenue Analytics chart
- Weekly Water Consumption Trend chart
- Recent Transactions table

### 2. Customers
- Search customers by name or ID
- View customer details (ID, name, address, contact)
- Customer status indicators (Active, Overdue, Suspended)
- Balance tracking
- Add new customers

### 3. Billing
- Total Outstanding amount
- Monthly billed amount
- Collection Rate percentage
- Bills table with status tracking
- Download bill functionality

### 4. Transactions
- Today's transaction count
- Daily inflows and outflows
- Net balance calculation
- Complete transaction history
- Transaction type indicators (Payment, Billing, Refund, Adjustment)

### 5. Reports
- Filter by type (Collection, Usage, Receivables, Payment, Customer)
- Generated reports listing
- Report metadata (date, records count, total value)
- Report status tracking
- Generate new reports

### 6. Notifications
- Total notifications count
- Pending reminders tracking
- Daily sent notifications
- Success rate monitoring
- Notification types: Overdue, Bill Due, System messages
- Visual status indicators

### 7. Access Control
- System roles overview (Administrator, Staff, Collector)
- Role permissions display
- Active users management
- User status tracking
- Last login information
- Add/remove users

## System Roles & Permissions

### Administrator
- ✓ View All
- ✓ Edit All
- ✓ Generate Reports
- ✓ Manage Users
- ✓ System Settings

### Staff
- ✓ View Customers
- ✓ Record Transactions
- ✓ Generate Reports
- ✓ View Analytics

### Collector
- ✓ View Customers
- ✓ Record Payments
- ✓ View Bills

## Database Tables

1. **customers** - Customer information and balances
2. **billing** - Bill records and payment status
3. **transactions** - All financial transactions
4. **water_consumption** - Water meter readings
5. **users** - System users and authentication
6. **notifications** - Customer notifications and reminders
7. **reports** - Generated reports metadata

## Development Notes

- Uses Chart.js for data visualization
- Responsive design for mobile and desktop
- RESTful API architecture
- Session-based authentication
- AJAX for asynchronous data loading
- Color palette strictly follows: F8FAFC, D9EAFD, BCCCDC, 9AA6B2

## Security Features

- Role-based access control (RBAC)
- Session management
- SQL injection prevention using prepared statements
- CORS headers for API security
- Password hashing (in production)

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Edge 90+
- Safari 14+

## Support & Maintenance

For issues or questions:
1. Check database connection in `api/config.php`
2. Verify Apache and MySQL are running
3. Check browser console for JavaScript errors
4. Review PHP error logs in XAMPP control panel

## Future Enhancements

- SMS notification integration
- PDF report generation
- Advanced analytics
- Mobile app version
- Online payment gateway integration
- Automated meter reading import

---

**Version**: 1.0.0  
**Last Updated**: November 2024  
**Developed for**: Conde Labak Rural Waterworks, Brgy. Conde Labak
