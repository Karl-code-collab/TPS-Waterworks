# File Structure Overview - Updated

## Complete Project Structure (Reorganized)

```
TPS Water Works/
│
├── 📄 index.html                    # Redirect to landing page
├── 📄 landing.html                  # Public landing page
│
├── 📄 README.md                     # Full documentation
├── 📄 SETUP.md                      # Quick setup guide
├── 📄 STRUCTURE.md                  # Old structure (deprecated)
├── 📄 PROJECT_SUMMARY.md            # Project overview
│
├── 📁 admin/                        # Admin/Staff Portal
│   ├── 📄 login.html                # Staff login page
│   ├── 📄 dashboard.html            # Admin dashboard with analytics
│   ├── 📄 customers.html            # Customer management
│   ├── 📄 billing.html              # Billing operations
│   ├── 📄 transactions.html         # Transaction management
│   ├── 📄 reports.html              # Report generation
│   ├── 📄 notifications.html        # Notification management
│   ├── 📄 access-control.html       # User access control
│   │
│   └── 📁 js/                       # Admin-specific JavaScript
│       ├── dashboard.js             # Dashboard logic & Chart.js
│       ├── customers.js             # Customer CRUD operations
│       ├── billing.js               # Billing operations
│       ├── transactions.js          # Transaction management
│       ├── reports.js               # Report filtering & display
│       ├── notifications.js         # Notification rendering
│       └── access-control.js        # User management
│
├── 📁 customer/                     # Customer Portal (NEW)
│   ├── 📄 login.html                # Customer login page
│   ├── 📄 dashboard.html            # Customer dashboard
│   ├── 📄 bills.html                # View bills
│   ├── 📄 payments.html             # Payment history
│   ├── 📄 consumption.html          # Water usage tracking
│   ├── 📄 profile.html              # Customer profile
│   │
│   ├── 📁 css/                      # Customer-specific styles
│   │   └── customer.css             # Customer portal styles
│   │
│   └── 📁 js/                       # Customer-specific JavaScript
│       ├── customer-login.js        # Customer authentication
│       ├── customer-dashboard.js    # Dashboard logic
│       ├── customer-bills.js        # Bill viewing
│       ├── customer-payments.js     # Payment history
│       ├── customer-consumption.js  # Usage tracking & charts
│       └── customer-profile.js      # Profile management
│
├── 📁 shared/                       # Shared Resources
│   │
│   ├── 📁 api/                      # Backend API (PHP)
│   │   ├── config.php               # DB config & helper functions
│   │   ├── auth.php                 # Login/logout endpoints
│   │   ├── customers.php            # Customer API
│   │   ├── billing.php              # Billing API
│   │   ├── transactions.php         # Transaction API + stats
│   │   ├── reports.php              # Report generation API
│   │   ├── notifications.php        # Notification API
│   │   └── users.php                # User management API
│   │
│   ├── 📁 css/                      # Shared styles
│   │   ├── main.css                 # Core styles
│   │   ├── components.css           # UI components
│   │   └── landing.css              # Landing page styles
│   │
│   └── 📁 js/                       # Shared JavaScript
│       ├── main.js                  # Common utilities & auth
│       └── landing.js               # Landing page logic
│
└── 📁 database/                     # Database
    └── schema.sql                   # Complete DB schema + sample data
```

## Portal Separation

### 🔐 Admin/Staff Portal (`/admin/`)
- Dashboard with analytics
- Customer management
- Billing operations
- Transaction recording
- Report generation
- Notification management
- User access control

### 👤 Customer Portal (`/customer/`)
- Personal dashboard
- View bills
- Payment history
- Water consumption tracking
- Profile management

### 🌐 Public Landing (`/landing.html`)
- Service information
- Login links for both portals

## Access URLs

- **Landing**: `http://localhost/TPS Water Works/landing.html`
- **Admin**: `http://localhost/TPS Water Works/admin/login.html`
- **Customer**: `http://localhost/TPS Water Works/customer/login.html`

## Key Benefits

✅ Separation of admin and customer features  
✅ Easier maintenance and updates  
✅ Better security through access isolation  
✅ Scalable architecture  
✅ Shared resources reduce code duplication  

---

**Last Updated**: November 2024 - Reorganized structure with separate admin and customer portals
