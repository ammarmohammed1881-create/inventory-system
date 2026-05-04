# 📦 InventoryPro — Full-Stack Inventory Management System

A production-ready, full-stack Inventory Management System built with React, Node.js, Express, and MongoDB.

---

## 🚀 Features

### Authentication & Security
- JWT-based login/registration with refresh tokens
- Role-based access control (Admin, Manager, Staff)
- Password encryption (bcrypt)
- Rate limiting, helmet security headers

### Dashboard
- Real-time KPI cards (products, revenue, purchases, profit)
- Low stock & out-of-stock alerts
- Expiry date alerts
- Monthly sales vs purchase trend charts
- Top products chart

### Product Management
- Full CRUD with image upload
- SKU, barcode, category, supplier, expiry date
- Purchase & selling price, tax, discount
- Search, filter by category/status
- Pagination
- Manual stock adjustment with inventory log

### Category & Supplier Management
- Color-coded categories with product count
- Supplier contact info, payment terms, ratings
- Purchase history per supplier

### Sales Module
- POS-style cart interface
- Auto stock decrement on sale
- Invoice number auto-generation
- Payment tracking (partial/paid/due)
- Sale cancellation restores stock
- View detailed invoice

### Purchase Module
- Purchase orders with supplier
- Auto stock increment on "Receive"
- Payment tracking

### Inventory Logs
- Complete stock movement history
- Types: sale, purchase, stock_in, stock_out, adjustment, return, damage, expired
- Filter by movement type

### Reports
- Sales report with date filter
- Inventory report
- Profit/Loss report with monthly chart
- Expiry report (categorized by urgency)
- Export to **Excel (.xlsx)** and **PDF**

### Notifications
- Low stock alerts
- Out-of-stock alerts
- Expiry alerts
- Mark read / Mark all read

### Multi-Warehouse Support
- Create & manage warehouse locations
- Assign products and transactions to warehouses

### User Management (Admin only)
- View all users, roles, last login
- Change user roles
- Activate/deactivate accounts

### Activity Log
- All user actions logged
- Filter by module (auth, products, sales, etc.)

### UI/UX
- Dark/Light mode toggle (persisted)
- Fully responsive (mobile + desktop)
- Sidebar navigation with badges
- Clean animations and transitions
- Loading skeletons

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Tailwind CSS, Chart.js, React Router v6 |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (access + refresh tokens) |
| File Upload | Multer |
| PDF Export | PDFKit |
| Excel Export | ExcelJS |
| HTTP Client | Axios |
| Notifications | react-hot-toast |

---

## 📁 Folder Structure

```
inventory-system/
├── backend/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── productController.js
│   │   ├── saleController.js
│   │   ├── purchaseController.js
│   │   ├── dashboardController.js
│   │   └── reportController.js
│   ├── middleware/
│   │   ├── auth.js              # JWT protect + authorize
│   │   ├── errorHandler.js
│   │   ├── upload.js            # Multer config
│   │   └── activityLogger.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Product.js
│   │   ├── Category.js
│   │   ├── Supplier.js
│   │   ├── Sale.js
│   │   ├── Purchase.js
│   │   └── index.js             # InventoryLog, Notification, ActivityLog, Warehouse
│   ├── routes/
│   │   ├── auth.js
│   │   ├── products.js
│   │   ├── categories.js
│   │   ├── suppliers.js
│   │   ├── sales.js
│   │   ├── purchases.js
│   │   ├── inventory.js
│   │   ├── dashboard.js
│   │   ├── reports.js
│   │   ├── notifications.js
│   │   ├── warehouses.js
│   │   ├── activity.js
│   │   └── users.js
│   ├── seed/
│   │   └── seedData.js          # Sample data
│   ├── uploads/                 # Product images (auto-created)
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   └── common/
│   │   │       ├── Layout.js    # Sidebar + Header
│   │   │       ├── LoadingScreen.js
│   │   │       └── index.js     # Modal, Table, Pagination, Badge, etc.
│   │   ├── context/
│   │   │   ├── AuthContext.js
│   │   │   └── ThemeContext.js
│   │   ├── pages/
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Products.js
│   │   │   ├── ProductDetail.js
│   │   │   ├── Categories.js
│   │   │   ├── Suppliers.js
│   │   │   ├── Sales.js
│   │   │   ├── NewSale.js
│   │   │   ├── Purchases.js
│   │   │   ├── Inventory.js
│   │   │   ├── Reports.js
│   │   │   ├── Notifications.js
│   │   │   ├── Warehouses.js
│   │   │   ├── Users.js
│   │   │   ├── ActivityLog.js
│   │   │   └── Profile.js
│   │   ├── services/
│   │   │   └── api.js           # Axios instance + all service helpers
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   ├── package.json
│   ├── tailwind.config.js
│   └── .env.example
│
├── package.json                 # Root (concurrent dev runner)
└── README.md
```

---

## ⚙️ Installation

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- npm or yarn

---

### 1. Clone / Extract the project

```bash
cd inventory-system
```

---

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/inventory_db

JWT_SECRET=your_super_secret_key_min_32_chars_change_this
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=another_secret_key_for_refresh_tokens
JWT_REFRESH_EXPIRES_IN=30d

FRONTEND_URL=http://localhost:3000

BCRYPT_ROUNDS=12
```

---

### 3. Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

Edit `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_NAME=InventoryPro
```

---

### 4. Seed Sample Data (Optional but Recommended)

```bash
cd backend
npm run seed
```

This creates:
- 3 users (admin, manager, staff)
- 1 warehouse
- 6 categories
- 3 suppliers
- 10 products (including some with low stock and near-expiry)

**Demo Credentials:**
| Role | Email | Password |
|---|---|---|
| Admin | admin@inventory.com | Admin@123 |
| Manager | manager@inventory.com | Manager@123 |
| Staff | staff@inventory.com | Staff@123 |

---

### 5. Run the Application

**Option A: Run both together (from root)**
```bash
# From root directory
npm install        # installs concurrently
npm run dev        # runs backend + frontend together
```

**Option B: Run separately**

Terminal 1 (Backend):
```bash
cd backend
npm run dev
# Runs on http://localhost:5000
```

Terminal 2 (Frontend):
```bash
cd frontend
npm start
# Runs on http://localhost:3000
```

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| POST | /api/auth/refresh | Refresh token |
| GET | /api/auth/me | Get current user |
| PUT | /api/auth/change-password | Change password |
| POST | /api/auth/logout | Logout |

### Products
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/products | List (search, filter, paginate) |
| POST | /api/products | Create (with image upload) |
| GET | /api/products/:id | Get single product |
| PUT | /api/products/:id | Update |
| DELETE | /api/products/:id | Soft delete |
| POST | /api/products/:id/adjust-stock | Adjust stock |
| GET | /api/products/:id/history | Movement history |
| GET | /api/products/low-stock | Low stock list |
| GET | /api/products/expiring | Expiring products |

### Sales
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/sales | List sales |
| POST | /api/sales | Create (auto-decrements stock) |
| GET | /api/sales/:id | Get sale |
| PATCH | /api/sales/:id/payment | Update payment |
| PATCH | /api/sales/:id/cancel | Cancel (restores stock) |
| GET | /api/sales/stats | Sales statistics |

### Purchases
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/purchases | List purchases |
| POST | /api/purchases | Create PO |
| GET | /api/purchases/:id | Get purchase |
| PATCH | /api/purchases/:id/receive | Receive (auto-increments stock) |
| PATCH | /api/purchases/:id/cancel | Cancel |

### Reports
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/reports/sales | Sales report (JSON/Excel/PDF) |
| GET | /api/reports/inventory | Inventory report |
| GET | /api/reports/profit-loss | Profit & loss |
| GET | /api/reports/expiry | Expiry report |

### Dashboard
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/dashboard/stats | Full dashboard stats |
| GET | /api/dashboard/inventory-trend | Inventory movement trend |

---

## 🔒 Role Permissions

| Feature | Admin | Manager | Staff |
|---|---|---|---|
| View all data | ✅ | ✅ | ✅ |
| Create products | ✅ | ✅ | ❌ |
| Edit products | ✅ | ✅ | ❌ |
| Delete products | ✅ | ❌ | ❌ |
| Adjust stock | ✅ | ✅ | ❌ |
| Create sales | ✅ | ✅ | ✅ |
| Cancel sales | ✅ | ✅ | ❌ |
| Create purchases | ✅ | ✅ | ❌ |
| Receive purchases | ✅ | ✅ | ❌ |
| Manage categories | ✅ | ✅ | ❌ |
| Manage suppliers | ✅ | ✅ | ❌ |
| Manage users | ✅ | ❌ | ❌ |
| Manage warehouses | ✅ | ❌ | ❌ |
| View activity log | ✅ | ✅ | ❌ |
| Export reports | ✅ | ✅ | ✅ |

---

## 📊 Database Schema Summary

| Collection | Key Fields |
|---|---|
| users | name, email, password (hashed), role, isActive, lastLogin |
| products | name, sku, category, supplier, purchasePrice, sellingPrice, quantity, reorderLevel, expiryDate, image |
| categories | name, description, color, icon |
| suppliers | name, code, email, phone, address, paymentTerms, rating |
| sales | invoiceNumber, customer, items[], subtotal, taxAmount, totalAmount, paymentStatus, status |
| purchases | purchaseNumber, supplier, items[], totalAmount, paymentStatus, status |
| inventorylogs | product, type, quantity, previousQuantity, newQuantity, reference |
| notifications | type, title, message, product, isRead, priority |
| activitylogs | user, action, module, description, ipAddress |
| warehouses | name, code, address, manager, capacity |

---

## 🚢 Production Deployment

### Backend (e.g., Railway, Render, Heroku)
1. Set all environment variables in your hosting dashboard
2. Set `NODE_ENV=production`
3. Use MongoDB Atlas for the database
4. Run `npm start`

### Frontend (e.g., Vercel, Netlify)
1. Set `REACT_APP_API_URL` to your deployed backend URL
2. Run `npm run build`
3. Deploy the `build/` folder

---

## 📝 License

MIT — free to use, modify, and distribute.
