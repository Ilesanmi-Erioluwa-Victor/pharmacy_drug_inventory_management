# Enhanced Pharmacy Drug Inventory Management System

> **Academic Final Year Project** — Delta State Polytechnic, Otefe-Oghara

A full-stack web-based pharmacy inventory management system that enables pharmacy staff to manage drug stock levels, track expiry dates, receive low-stock alerts, record dispensing transactions linked to patient records, and generate inventory reports for management review.


## Abstract

This project designs and implements an Enhanced Pharmacy Drug Inventory Management System to address the challenges of manual pharmaceutical inventory tracking. The system provides real-time stock monitoring, automated expiry and low-stock alerts, role-based access control, and comprehensive reporting — reducing human error and improving operational efficiency in pharmacy settings.

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 18 + Vite | SPA framework with fast HMR |
| Styling | Tailwind CSS 3 | Utility-first responsive design |
| State | React Context (useAuth) | Global authentication state |
| HTTP Client | Axios | API communication with interceptors |
| Charts | Recharts | Dashboard analytics visualisations |
| Routing | React Router DOM v6 | Client-side routing with role guards |
| Icons | Heroicons | Consistent SVG icon set |
| Notifications | React Hot Toast | Toast-based user feedback |
| Backend | Node.js + Express 4 | REST API server |
| Database | MongoDB + Mongoose 8 | Document database with ODM |
| Authentication | JWT + bcryptjs | Token-based auth with password hashing |
| File Uploads | Multer | Drug image uploads (JPEG/PNG, 2MB max) |
| Email | Nodemailer | Low-stock and expiry email alerts |
| PDF Generation | pdfkit | Dispensing receipts and reports |
| Scheduling | node-cron | Daily automated alert jobs |
| Environment | dotenv | Configuration management |

---

## Custom Tailwind Color Scheme

The entire UI is built around a pharmacy-specific colour palette defined in `client/tailwind.config.js`:

```js
colors: {
  primary: {
    DEFAULT: '#1B4F8A',   // Deep Pharmacy Blue — main brand color
    light:   '#2D72C8',   // Hover/active states
    dark:    '#102F54',   // Sidebar, navbar background
    pale:    '#E8F0FB',   // Background tints, card fills
  },
  accent: {
    DEFAULT: '#0F9D58',   // Pharmacy Green — success, stock OK
    light:   '#D4EDDA',   // Green badge backgrounds
    dark:    '#0A7A45',   // Hover state
  },
  warning: {
    DEFAULT: '#F4A800',   // Low stock warning amber
    light:   '#FFF3CD',   // Warning badge background
    dark:    '#C47F00',
  },
  neutral: {
    50:  '#F7F9FC',  100: '#EEF2F7',  200: '#DDE4EE',
    300: '#BCC8DA',  400: '#8FA3BA',  500: '#5F7A96',
    600: '#445C72',  700: '#2E3F52',  800: '#1A2535',  900: '#0D1520',
  },
  status: {
    success: '#0F9D58',  warning:  '#F4A800',
    danger:  '#DC3545',  info:     '#0891B2',
    expired: '#DC3545',  expiring: '#F4A800',
    instock: '#0F9D58',  outstock: '#DC3545',
  },
}
```

**Design rules applied throughout the UI:**
- Navbar and Sidebar background → `primary.dark` (#102F54)
- Page background → `neutral.50` (#F7F9FC)
- Cards → white with `neutral.200` border and soft drop shadow
- Primary buttons → `primary.DEFAULT` (#1B4F8A) with white text
- Success/In-Stock badges → `accent.DEFAULT` background, white text
- Low-Stock badges → `warning.DEFAULT` background, dark text
- Expired badges → `status.danger` (#DC3545) background, white text
- Table header rows → `primary.pale` (#E8F0FB)
- Active sidebar item → `primary.light` with white text
- Dashboard metric cards → white with coloured left border accent

---

## Database Schema (Mongoose Models)

The system uses 7 MongoDB collections linked via ObjectId references:

### Entity Relationships

```
User ──────────────┬──< Drug.addedBy
                   ├──< StockMovement.performedBy
                   ├──< DispensingRecord.dispensedBy
                   ├──< AuditLog.performedBy
                   └──< Category.createdBy

Category ──────────< Drug.category
Supplier ──────────< Drug.supplier
                   ──< StockMovement.supplier

Drug ──────────────< StockMovement.drug
                   ──< DispensingRecord.items.drug
```

### Model Summary

| Model | Key Fields | Purpose |
|-------|-----------|---------|
| **User** | fullName, email, password (bcrypt), role (admin/pharmacist/manager), isActive | System users with RBAC |
| **Category** | name (unique), description, createdBy | Drug classification |
| **Supplier** | name, contactPerson, phone, email, isActive | Supply chain tracking |
| **Drug** | drugCode (auto: DRG-NNNN), name, category, supplier, dosageForm, strength, quantityInStock, minimumStockLevel, unitPrice, sellingPrice, expiryDate, batchNumber, storageCondition, isActive | Core inventory records |
| **StockMovement** | drug, movementType (Stock In/Stock Out/Adjustment/Return/Damage Write-Off), quantity, previousStock, newStock, reason, performedBy, date | Full stock audit trail |
| **DispensingRecord** | dispensingCode (auto: DISP-YYYYNNNNN), patientName, patientID, items[{drug, quantity, unitPrice, totalPrice}], totalAmount, paymentMethod, dispensedBy, date | Patient dispensing records |
| **AuditLog** | performedBy, action, targetModel, targetId, details, ipAddress, timestamp | System-wide activity log |

---

## System Requirements

- **Node.js** v18 or higher
- **MongoDB** v6 or higher (local installation or Atlas cloud)
- **npm** v9 or higher
- Modern browser (Chrome, Firefox, Edge, Safari)

---

## Local Installation Guide

### 1. Clone the repository

```bash
git clone <repository-url>
cd pharmacy-inventory-system
```

### 2. Configure environment variables

```bash
# Server
cp server/.env.example server/.env
# Edit server/.env with your MongoDB URI, JWT secret, and email credentials
```

### 3. Start MongoDB

```bash
# If using local MongoDB
mongod

# Or ensure your MongoDB Atlas cluster is accessible
```

### 4. Install and start the backend server

```bash
cd server
npm install
npm run seed        # Seed initial data (admin, pharmacist, manager, sample drugs)
npm run dev          # Starts on http://localhost:5000
```

### 5. Install and start the frontend client

```bash
cd client
npm install
npm run dev          # Starts on http://localhost:5173
```

### 6. Open the application

Navigate to **http://localhost:5173** in your browser.

---

## Environment Variables Reference

| Variable | Description | Example Value |
|----------|-------------|---------------|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Runtime environment | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/pharmacy_inventory_db` |
| `JWT_SECRET` | Secret key for JWT signing | `<random 64-char hex string>` |
| `JWT_EXPIRES_IN` | Token lifetime | `8h` |
| `EMAIL_HOST` | SMTP server host | `smtp.gmail.com` |
| `EMAIL_PORT` | SMTP server port | `587` |
| `EMAIL_USER` | SMTP username / email | `youremail@gmail.com` |
| `EMAIL_PASS` | SMTP password / app password | `your_app_password` |
| `EMAIL_FROM` | Sender address for emails | `PharmacySystem <youremail@gmail.com>` |
| `CLIENT_URL` | Frontend URL for CORS + reset links | `http://localhost:5173` |
| `PHARMACY_NAME` | Appears on PDF receipts | `City Pharmacy` |
| `PHARMACY_ADDRESS` | Appears on PDF receipts | `123 Health Street, Lagos, Nigeria` |
| `PHARMACY_PHONE` | Appears on PDF receipts | `+234 800 000 0000` |

---

## Sample Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@pharmacy.com` | `Admin@1234` |
| **Pharmacist** | `pharmacist@pharmacy.com` | `Pharma@1234` |
| **Manager** | `manager@pharmacy.com` | `Manager@1234` |

---

## Role and Permission Matrix

| Feature | Admin | Pharmacist | Manager |
|---------|:-----:|:----------:|:-------:|
| Login / Access system | ✅ | ✅ | ✅ |
| View drug inventory | ✅ | ✅ | ✅ |
| Add / Edit drug | ✅ | ✅ | ❌ |
| Delete / Deactivate drug | ✅ | ❌ | ❌ |
| Add stock (Stock In) | ✅ | ✅ | ❌ |
| Adjust stock levels | ✅ | ✅ | ❌ |
| Record dispensing | ✅ | ✅ | ❌ |
| View dispensing history | ✅ | ✅ | ✅ |
| View stock movements | ✅ | ✅ | ✅ |
| View low-stock / expiry alerts | ✅ | ✅ | ✅ |
| Manage categories | ✅ | ❌ | ❌ |
| Manage suppliers | ✅ | ✅ | ❌ |
| Manage system users | ✅ | ❌ | ❌ |
| View admin dashboard | ✅ | ❌ | ✅ |
| Generate / export reports | ✅ | ❌ | ✅ |
| View audit logs | ✅ | ❌ | ❌ |

---

## Project Structure

```
pharmacy-inventory-system/
├── client/                              # React + Vite frontend
│   ├── src/
│   │   ├── api/index.js                 # Axios instance with JWT interceptors
│   │   ├── components/
│   │   │   ├── common/                  # Button, Input, Modal, Badge, Spinner, Pagination, etc.
│   │   │   └── layout/                 # Navbar, Sidebar, AuthenticatedLayout, PageWrapper
│   │   ├── context/AuthContext.jsx       # Global auth state provider
│   │   ├── hooks/                       # useAuth, useFetch, useSearch, useStockAlerts
│   │   ├── pages/
│   │   │   ├── auth/                    # Login, ForgotPassword, ResetPassword
│   │   │   ├── admin/                   # Dashboard, UserManagement, AuditLogs
│   │   │   ├── pharmacist/              # DrugList, AddDrug, EditDrug, Dispense
│   │   │   ├── manager/                 # StockOverview
│   │   │   ├── drugs/                   # DrugList, AddDrug, EditDrug, DrugDetail
│   │   │   ├── stock/                   # StockIn, StockAdjust
│   │   │   ├── dispensing/              # Dispense, DispensingHistory, DispensingDetail
│   │   │   ├── alerts/                  # LowStockAlerts, ExpiryAlerts
│   │   │   ├── suppliers/               # SupplierManagement
│   │   │   ├── categories/              # CategoryManagement
│   │   │   ├── reports/                 # Reports (charts + PDF export)
│   │   │   └── profile/                 # Profile (view/edit + password change)
│   │   ├── routes/                      # AppRoutes, ProtectedRoute, RoleRoute
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tailwind.config.js               # Custom pharmacy colour palette
│   └── vite.config.js
│
├── server/                              # Node.js + Express backend
│   ├── config/                          # db.js (MongoDB), email.js (Nodemailer)
│   ├── controllers/                     # Auth, Drug, Category, Supplier, Stock, Dispensing, User, Report
│   ├── middleware/                       # authMiddleware, roleMiddleware, errorMiddleware, alertMiddleware
│   ├── models/                          # User, Drug, Category, Supplier, StockMovement, DispensingRecord, AuditLog
│   ├── routes/                          # RESTful API route definitions
│   ├── utils/                           # generateToken, generateDrugCode, checkStockAlerts, pdfGenerator
│   ├── jobs/                            # alertScheduler (node-cron: daily 8AM)
│   ├── seed/                            # seedData.js (initial test data)
│   ├── server.js                        # Express entry point
│   └── .env                             # Environment configuration
│
└── README.md
```

---

## Key Features

### 1. Drug Inventory Management
- Full CRUD with auto-generated drug codes (DRG-NNNN)
- Status badges: In Stock (green), Low Stock (amber), Out of Stock (red), Expired (red), Expiring Soon (amber)
- Search by name, code, batch number; filter by category, status; sort by multiple fields

### 2. Stock Management
- Stock In: Record new arrivals from suppliers with invoice tracking
- Stock Adjustment: Correct discrepancies or write off damaged goods
- Complete audit trail via StockMovement model (previousStock → newStock)

### 3. Dispensing System
- Dynamic multi-drug dispensing per transaction
- Real-time stock validation prevents over-dispensing
- Expired drugs excluded from dispensing dropdown
- Auto-generated dispensing codes (DISP-YYYYNNNNN)
- PDF receipt generation

### 4. Automated Alert System
- **Real-time:** Low-stock check after every dispensing deduction
- **Scheduled:** Daily cron job (8:00 AM) sends email summaries of low-stock, expired, and expiring drugs
- **In-app:** Dashboard alert banners and sidebar notification badges

### 5. Role-Based Access Control (RBAC)
- Three roles: Admin, Pharmacist, Manager
- Backend: `roleMiddleware` checks JWT-decoded role against permitted roles
- Frontend: `RoleRoute` components conditionally render sidebar items and pages

### 6. Security
- Passwords hashed with bcryptjs (salt rounds: 10)
- JWT tokens expire in 8 hours
- All protected routes verified via `authMiddleware`
- Atomic stock updates prevent race conditions (`findOneAndUpdate` with conditional queries)
- CORS restricted to frontend origin
- Multer validates image uploads (JPEG/PNG only, max 2MB)

### 7. Reports & Analytics
- Dashboard with Recharts: bar charts (dispensing trends), pie charts (category breakdown)
- Exportable PDF reports: inventory, dispensing, stock movement, expiry

---

## API Endpoints Summary

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/auth/login` | Authenticate user, return JWT | Public |
| GET | `/api/auth/me` | Get current user profile | Authenticated |
| GET | `/api/drugs` | List all drugs (paginated, searchable) | All roles |
| POST | `/api/drugs` | Add new drug | Admin, Pharmacist |
| PUT | `/api/drugs/:id` | Update drug details | Admin, Pharmacist |
| DELETE | `/api/drugs/:id` | Soft-delete (deactivate) drug | Admin only |
| GET | `/api/drugs/low-stock` | List drugs below minimum level | All roles |
| GET | `/api/drugs/expired` | List expired drugs | All roles |
| POST | `/api/stock/in` | Record stock arrival | Admin, Pharmacist |
| POST | `/api/stock/adjust` | Adjust stock quantity | Admin, Pharmacist |
| GET | `/api/stock/history` | Full stock movement log | All roles |
| POST | `/api/dispensing` | Record dispensing transaction | Admin, Pharmacist |
| GET | `/api/dispensing` | List dispensing records | All roles |
| GET | `/api/reports/summary` | Dashboard summary metrics | Admin, Manager |
| GET | `/api/reports/category-breakdown` | Stock value by category | Admin, Manager |
| GET | `/api/reports/export/:type` | Export PDF reports | Admin, Manager |
| POST | `/api/users` | Create new user | Admin only |
| GET | `/api/users` | List all users | Admin only |
| GET | `/api/audit` | View audit logs | Admin only |

---


## Known Limitations

- No barcode scanner integration
- No offline mode
- No SMS notifications (email only)
- No insurance claims integration

## Future Improvements

- Barcode/QR code scanning for drug lookup
- SMS alerts via Termii or Twilio
- Mobile application (React Native)
- Insurance billing integration
- Multi-branch pharmacy support

---

## References

- React Documentation. (2024). *React — A JavaScript library for building user interfaces.* https://react.dev
- Tailwind CSS. (2024). *Utility-First CSS Framework.* https://tailwindcss.com
- MongoDB. (2024). *MongoDB Documentation.* https://www.mongodb.com/docs
- Express.js. (2024). *Express: Fast, unopinionated, minimalist web framework for Node.js.* https://expressjs.com
- jsonwebtoken. (2024). *JSON Web Token implementation for Node.js.* https://github.com/auth0/node-jsonwebtoken
- Recharts. (2024). *A composable charting library built on React components.* https://recharts.org
- pdfkit. (2024). *A JavaScript PDF generation library.* https://pdfkit.org
- Nodemailer. (2024). *Send emails from Node.js.* https://nodemailer.com

---
