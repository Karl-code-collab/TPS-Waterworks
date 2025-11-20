# File Structure Overview

## Complete Project Structure

```
TPS Water Works/
│
├── 📄 index.html                    # Login page (Entry point)
├── 📄 dashboard.html                # Main dashboard with charts
├── 📄 customers.html                # Customer management
├── 📄 billing.html                  # Billing & payment processing
├── 📄 transactions.html             # Transaction recording
├── 📄 reports.html                  # Report generation
├── 📄 notifications.html            # Notification system
├── 📄 access-control.html           # User access management
│
├── 📄 README.md                     # Full documentation
├── 📄 SETUP.md                      # Quick setup guide
├── 📄 STRUCTURE.md                  # This file
│
├── 📁 css/
│   ├── main.css                     # Core styles (colors, layout, components)
│   └── components.css               # UI components (cards, modals, badges)
│
├── 📁 js/
│   ├── main.js                      # Common utilities & auth
│   ├── dashboard.js                 # Dashboard logic & Chart.js
│   ├── customers.js                 # Customer CRUD operations
│   ├── billing.js                   # Billing operations
│   ├── transactions.js              # Transaction management
│   ├── reports.js                   # Report filtering & display
│   ├── notifications.js             # Notification rendering
│   └── access-control.js            # User management
│
├── 📁 api/
│   ├── config.php                   # DB config & helper functions
│   ├── auth.php                     # Login/logout endpoints
│   ├── customers.php                # Customer API (GET, POST, PUT, DELETE)
│   ├── billing.php                  # Billing API
│   ├── transactions.php             # Transaction API + stats
│   ├── reports.php                  # Report generation API
│   ├── notifications.php            # Notification API
│   └── users.php                    # User management API
│
└── 📁 database/
    └── schema.sql                   # Complete DB schema + sample data
```

## Page-to-File Mapping

### 🔐 Login Page
- **HTML**: index.html
- **CSS**: css/main.css, css/components.css
- **JS**: js/main.js
- **API**: api/auth.php

### 📊 Dashboard
- **HTML**: dashboard.html
- **CSS**: css/main.css, css/components.css
- **JS**: js/main.js, js/dashboard.js
- **API**: api/transactions.php (stats endpoint)
- **Library**: Chart.js (CDN)

### 👥 Customers
- **HTML**: customers.html
- **CSS**: css/main.css, css/components.css
- **JS**: js/main.js, js/customers.js
- **API**: api/customers.php

### 📄 Billing
- **HTML**: billing.html
- **CSS**: css/main.css, css/components.css
- **JS**: js/main.js, js/billing.js
- **API**: api/billing.php

### 💳 Transactions
- **HTML**: transactions.html
- **CSS**: css/main.css, css/components.css
- **JS**: js/main.js, js/transactions.js
- **API**: api/transactions.php

### 📈 Reports
- **HTML**: reports.html
- **CSS**: css/main.css, css/components.css
- **JS**: js/main.js, js/reports.js
- **API**: api/reports.php

### 🔔 Notifications
- **HTML**: notifications.html
- **CSS**: css/main.css, css/components.css
- **JS**: js/main.js, js/notifications.js
- **API**: api/notifications.php

### 🔒 Access Control
- **HTML**: access-control.html
- **CSS**: css/main.css, css/components.css
- **JS**: js/main.js, js/access-control.js
- **API**: api/users.php

## Database Tables

```
tps_waterworks (Database)
├── customers              # Customer information
├── billing                # Bills and payment status
├── transactions           # All financial transactions
├── water_consumption      # Meter readings
├── users                  # System users
├── notifications          # Customer notifications
└── reports                # Report metadata
```

## Color Palette Variables

Defined in `css/main.css`:
```css
--color-primary: #F8FAFC      /* Light background */
--color-secondary: #D9EAFD    /* Light blue */
--color-accent: #BCCCDC       /* Medium blue-gray */
--color-dark: #9AA6B2         /* Dark blue-gray */
```

## Key Technologies

- **Frontend**: HTML5, CSS3 (Flexbox, Grid), Vanilla JavaScript
- **Backend**: PHP 7.4+ (OOP, Prepared Statements)
- **Database**: MySQL 8.0+ (Relational, Normalized)
- **Charts**: Chart.js (Bar, Line charts)
- **Architecture**: REST API, SPA-like navigation

## File Sizes (Approximate)

- HTML files: ~5-8 KB each
- CSS files: ~15-20 KB total
- JS files: ~5-10 KB each
- SQL schema: ~10 KB
- Total project: ~150 KB

## Dependencies

### External (CDN)
- Chart.js v3.x (for charts)

### Internal
- All files are self-contained
- No npm or composer required
- Works offline after setup

---

**Note**: This structure follows modern web development practices with separation of concerns, modular architecture, and RESTful API design.
