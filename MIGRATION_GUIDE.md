# File Structure Reorganization - Migration Guide

## What Changed

The TPS Water Works system has been reorganized into separate **Admin** and **Customer** portals for better organization and user experience.

### Old Structure
```
TPS Water Works/
├── *.html (all pages in root)
├── css/ (all styles)
├── js/ (all scripts)
└── api/ (all APIs)
```

### New Structure
```
TPS Water Works/
├── landing.html (public page)
├── admin/ (staff portal)
├── customer/ (customer portal)
└── shared/ (common resources)
```

## New Features

### Customer Portal 🆕
Located in `/customer/` folder:
- **Login Page**: Separate login for customers using account number
- **Dashboard**: Overview of bills, payments, and consumption
- **My Bills**: View all bills with filtering options
- **Payments**: Payment history and receipts
- **Water Usage**: Consumption tracking with charts
- **Profile**: Manage account information

### Admin Portal
Located in `/admin/` folder:
- All existing admin features (dashboard, customers, billing, etc.)
- Updated paths to use shared resources

### Shared Resources
Located in `/shared/` folder:
- **API**: All backend PHP files
- **CSS**: Common stylesheets
- **JS**: Shared JavaScript utilities

## Access Points

### For Customers:
1. Visit: `http://localhost/TPS Water Works/landing.html`
2. Click "Customer Portal" button
3. Login with account number and password

### For Staff:
1. Visit: `http://localhost/TPS Water Works/landing.html`
2. Click "Staff Login" button
3. Login with email and password

**Direct URLs:**
- Customer Login: `http://localhost/TPS Water Works/customer/login.html`
- Admin Login: `http://localhost/TPS Water Works/admin/login.html`

## File Locations

### HTML Files
| Old Location | New Location |
|-------------|--------------|
| `index.html` | Now redirects to `landing.html` |
| `dashboard.html` | `admin/dashboard.html` |
| `customers.html` | `admin/customers.html` |
| `billing.html` | `admin/billing.html` |
| `transactions.html` | `admin/transactions.html` |
| `reports.html` | `admin/reports.html` |
| `notifications.html` | `admin/notifications.html` |
| `access-control.html` | `admin/access-control.html` |
| `staff-login.html` | `admin/login.html` |
| *(new)* | `customer/login.html` |
| *(new)* | `customer/dashboard.html` |
| *(new)* | `customer/bills.html` |
| *(new)* | `customer/payments.html` |
| *(new)* | `customer/consumption.html` |
| *(new)* | `customer/profile.html` |

### CSS Files
| Old Location | New Location |
|-------------|--------------|
| `css/main.css` | `shared/css/main.css` |
| `css/components.css` | `shared/css/components.css` |
| `css/landing.css` | `shared/css/landing.css` |
| *(new)* | `customer/css/customer.css` |

### JavaScript Files
| Old Location | New Location |
|-------------|--------------|
| `js/main.js` | `shared/js/main.js` |
| `js/landing.js` | `shared/js/landing.js` |
| `js/dashboard.js` | `admin/js/dashboard.js` |
| `js/customers.js` | `admin/js/customers.js` |
| `js/billing.js` | `admin/js/billing.js` |
| `js/transactions.js` | `admin/js/transactions.js` |
| `js/reports.js` | `admin/js/reports.js` |
| `js/notifications.js` | `admin/js/notifications.js` |
| `js/access-control.js` | `admin/js/access-control.js` |
| *(new)* | `customer/js/customer-*.js` (6 files) |

### API Files
| Old Location | New Location |
|-------------|--------------|
| `api/*.php` | `shared/api/*.php` |

## Breaking Changes

⚠️ **Important**: All file paths have been updated automatically. However, if you have:
- Bookmarks to old pages
- External links to specific pages
- Custom scripts referencing old paths

You will need to update them to the new structure.

## Benefits of New Structure

✅ **Better Organization**: Admin and customer features are clearly separated  
✅ **Improved Security**: Customers can only access customer-specific features  
✅ **Easier Maintenance**: Changes to one portal don't affect the other  
✅ **Better UX**: Dedicated interfaces for different user types  
✅ **Scalability**: Easy to add new features to either portal  
✅ **Code Reusability**: Shared resources eliminate duplication  

## Developer Notes

### Path Updates
All HTML files have been automatically updated to use the correct paths:
- CSS: `../shared/css/...`
- JS: `../shared/js/...` and `js/...` (for portal-specific files)
- API: `../shared/api/...`

### Adding New Features

**For Admin Portal:**
1. Create HTML in `/admin/`
2. Create JS in `/admin/js/`
3. Use shared CSS from `/shared/css/`
4. Call APIs from `/shared/api/`

**For Customer Portal:**
1. Create HTML in `/customer/`
2. Create JS in `/customer/js/`
3. Use shared CSS + `/customer/css/customer.css`
4. Call APIs from `/shared/api/`

### API Structure
All APIs remain in `/shared/api/` and can be used by both portals. No changes needed to existing API calls - paths have been automatically updated.

## Testing Checklist

After migration, test:
- [ ] Landing page loads correctly
- [ ] Customer login works
- [ ] Customer dashboard displays data
- [ ] Customer can view bills
- [ ] Customer can view payments
- [ ] Customer can view consumption
- [ ] Admin login works
- [ ] Admin dashboard loads with charts
- [ ] All admin features work (customers, billing, etc.)
- [ ] Navigation between pages works
- [ ] CSS styling is correct on all pages
- [ ] API calls return data correctly

## Rollback (if needed)

If you need to rollback to the old structure, the old files are still in the root folder. Simply:
1. Delete `/admin/`, `/customer/`, `/shared/` folders
2. Restore file paths in root HTML files
3. Move CSS back to `/css/`
4. Move JS back to `/js/`
5. Move API back to `/api/`

However, note that you'll lose the new customer portal features.

## Support

For questions or issues with the new structure:
1. Check `NEW_STRUCTURE.md` for file locations
2. Review `README.md` for setup instructions
3. Consult `PROJECT_SUMMARY.md` for feature documentation

---

**Migration Date**: November 2024  
**Version**: 2.0  
**Status**: ✅ Complete
