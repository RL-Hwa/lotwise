# LotWise — Subdivision Lot & Property Management System

LotWise is a full-stack web application designed for subdivision administrators to manage residential vacant lots and house-and-lot records in one centralized system. It provides a dynamic inventory dashboard, a database-driven block-based lot map, full property CRUD management, an actor-attributed audit trail, and on-demand CSV inventory exports.

> **Important Scope Notice:** LotWise is an **administrator-facing classroom prototype**, not a production-secured commercial real estate platform. All registered users share the `admin` role, sign-up is gated by a server-side registration code (`ADMIN_SIGNUP_CODE`), and JWT authentication tokens are stored in browser `localStorage` for educational simplicity. Production deployments would require hardened session/cookie management (`HttpOnly`, `Secure`, `SameSite` cookies), role hierarchies, and formal invitation workflows.

---

## Features Implemented

* **Administrator Authentication:** Sign-up gated by a server-only registration code, bcrypt password hashing, JWT login (8-hour token expiry), session restoration via `/api/auth/me`, and protected frontend/backend routes.
* **Dynamic Dashboard:** Real-time counts and percentages for Total, Available, Reserved, and Sold properties, an availability breakdown visualization, and the five most recent audit events with acting administrator names.
* **Interactive Block-Based Lot Map:** Dynamically renders Blocks A, B, and C (and any future blocks in MySQL) with color-coded clickable property tiles (`Available` = green, `Reserved` = amber, `Sold` = red) alongside text labels and quick detail/edit views.
* **Property Records (CRUD):** Search by property code, lot number, or owner; filter by block, property type (`Vacant Lot` / `House & Lot`), and status; plus Create, View, Edit, and Delete with server-side validation and duplicate prevention.
* **Actor-Attributed Activity History:** Logs every `created`, `updated`, `status_changed`, and `deleted` event inside MySQL transactions using the verified JWT user (`req.user`). Snapshots of property codes and administrator names/emails are preserved even if a property or user record is deleted (`ON DELETE SET NULL`).
* **Live CSV Export:** Streams a freshly queried `subdivision_property_records.csv` directly from MySQL with joined block and administrator names, proper CSV escaping, spreadsheet formula-injection protection, and a UTF-8 BOM for Excel compatibility.

### Intentionally Out of Scope
* Public buyer/customer portals or self-service accounts
* Online payments, billing, HOA dues, or installment tracking
* Property booking/reservation checkout flows
* Real-world GPS/Google Maps or drag-and-drop coordinate map editors
* Real-time WebSockets or multi-role permission tiers

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`client/`)** | React (Vite), Tailwind CSS, React Router, Axios, Lucide React |
| **Backend (`server/`)** | Node.js, Express.js (CommonJS), `mysql2/promise`, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`, Nodemon (dev) |
| **Database (`database/`)** | MySQL (InnoDB, foreign keys, transactions) |
| **Tools** | Visual Studio Code, MySQL Workbench, Postman, Git & GitHub |

---

## Application Architecture

```text
[ React Frontend (Vite) ]
        │  Axios HTTP requests (JSON + Authorization: Bearer <JWT>)
        ▼
[ Express REST API (Node.js) ]
        │  JWT middleware (req.user) + validation + SQL transactions
        ▼
[ MySQL Database (lotwise_db) ]
           users | blocks | properties | property_history
```

1. **MySQL** is the single source of truth for users, blocks, current property inventory, and audit logs.
2. **Express** validates inputs, authenticates protected routes with JWT middleware, derives the acting administrator strictly from the verified token (`req.user`), and executes property + history writes inside transactions.
3. **React** renders the responsive admin interface and refetches data from the API after create, update, or delete actions so the Dashboard, Lot Map, Property Records, and Activity History remain synchronized.

---

## Folder Structure

```text
lotwise/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/       # ProtectedRoute, StatusBadge, LoadingState, ErrorState, EmptyState
│   │   ├── context/          # AuthContext.jsx
│   │   ├── layouts/          # AppLayout.jsx (sidebar, header, CSV download)
│   │   ├── pages/            # Login, Signup, Dashboard, LotMap, Properties, History
│   │   ├── services/         # api.js (Axios instance + Bearer interceptor)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/           # db.js (mysql2/promise connection pool)
│   │   ├── middleware/       # authMiddleware.js (JWT verification)
│   │   ├── routes/           # authRoutes.js, blocks.js, properties.js, history.js, dashboard.js
│   │   ├── utils/            # Validation and CSV helpers
│   │   └── app.js            # Express entry point & route mounting
│   ├── .env.example
│   └── package.json
├── database/
│   └── lotwise.sql           # Schema + idempotent seed data (Blocks A–C & 13 sample properties)
├── docs/
│   ├── postman/              # Postman collection & testing walkthrough
│   ├── QA_CHECKLIST.md       # End-to-end manual QA test checklist
│   └── DEMO_GUIDE.md         # 3–5 minute professor presentation guide
├── .gitignore
└── README.md
```

---

## Prerequisites

* **Node.js (LTS)** and **npm** (`node -v`, `npm -v`)
* **MySQL Server** and **MySQL Workbench**
* **Git** (`git --version`)
* **Postman** *(optional, for API endpoint testing)*

---

## Installation & Setup

### 1. Clone the Repository
```powershell
git clone [https://github.com/RL-Hwa/lotwise.git](https://github.com/RL-Hwa/lotwise.git)
cd lotwise
```

### 2. Set Up the MySQL Database (MySQL Workbench)
1. Open **MySQL Workbench** and connect to your local MySQL Server.
2. Go to **File → Open SQL Script…** and select `database/lotwise.sql`.
3. Click the **Execute** (lightning bolt) icon to create `lotwise_db`, all four tables (`users`, `blocks`, `properties`, `property_history`), Blocks A–C, and 13 sample properties.
4. Refresh the **Schemas** panel and verify with:
   ```sql
   USE lotwise_db;
   SHOW TABLES;
   SELECT property_code, property_type, status, price FROM properties ORDER BY block_id, lot_number;
   ```
   *(No default administrator accounts are seeded. Administrators register through the Sign Up page using your local `ADMIN_SIGNUP_CODE`.)*

### 3. Configure Backend Environment (`server/.env`)
1. Copy `server/.env.example` and rename the copy to **`server/.env`**.
2. Fill in your local MySQL credentials and private secrets (never commit `server/.env` to GitHub):
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_local_mysql_password
   DB_NAME=lotwise_db
   JWT_SECRET=replace_with_a_long_random_secret_string
   ADMIN_SIGNUP_CODE=replace_with_your_local_admin_registration_code
   ```

### 4. Configure Frontend Environment (Optional)
By default, `client/src/services/api.js` connects to `http://localhost:5000/api`. If you need a custom API URL locally, copy `client/.env.example` to `client/.env` and set:
```env
VITE_API_URL=http://localhost:5000/api
```

### 5. Install Dependencies
Open two terminals (or run sequentially):
```powershell
# Backend dependencies
cd server
npm install

# Frontend dependencies (from project root)
cd ..\client
npm install
```

---

## Running the Application Locally

Run the backend and frontend in **two separate terminals**:

**Terminal 1 — Backend API (`lotwise/server`):**
```powershell
cd server
npm run dev
```
Verify the API and MySQL connection at `http://localhost:5000/api/health`.

**Terminal 2 — Frontend Client (`lotwise/client`):**
```powershell
cd client
npm run dev
```
Open the URL printed by Vite (typically `http://localhost:5173`), click **Sign Up**, register an administrator account with your `ADMIN_SIGNUP_CODE`, and log in. Press `Ctrl + C` in each terminal to stop the servers.

---

## API Endpoint Reference

### Public Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifies Express server and MySQL pool connectivity |
| `POST` | `/api/auth/signup` | Creates an admin account after validating `registration_code` |
| `POST` | `/api/auth/login` | Verifies email/password and returns a signed JWT + safe user object |

### Protected Administrator Endpoints (`Authorization: Bearer <token>`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/auth/me` | Returns the currently authenticated administrator (without `password_hash`) |
| `GET` | `/api/blocks` | Lists subdivision blocks ordered by `display_order` |
| `GET` | `/api/properties` | Lists current properties; supports `search`, `block`, `status`, and `type` query params |
| `GET` | `/api/properties/:id` | Returns full details for a single property joined with its block |
| `POST` | `/api/properties` | Validates and creates a property + `created` history event in a transaction |
| `PUT` | `/api/properties/:id` | Updates a property + logs `updated` or `status_changed` in a transaction |
| `DELETE` | `/api/properties/:id` | Logs a `deleted` history snapshot and deletes the property in a transaction |
| `GET` | `/api/properties/export/csv` | Streams a freshly generated CSV of all current properties |
| `GET` | `/api/history` | Lists audit history newest-first; supports `search`, `action`, and `limit` |
| `GET` | `/api/dashboard/summary` | Returns total/status counts and the 5 most recent activity events |

---

## CSV Export Behavior

* Every click of **Download CSV** runs a live `SELECT` query against the current `properties` table joined to `blocks` and `users` (for `created_by_name` and `updated_by_name`). No static CSV copy is stored on disk.
* Columns exported in order: `property_code`, `block`, `lot_number`, `property_type`, `lot_area_sqm`, `floor_area_sqm`, `bedrooms`, `bathrooms`, `price`, `status`, `owner_name`, `description`, `created_by_name`, `updated_by_name`, `created_at`, `updated_at`.
* Newly created and edited properties immediately reflect updated values; deleted properties are omitted from the CSV while their deletion events remain in Activity History.
* Fields containing commas, quotes, or newlines are properly escaped, leading formula characters are neutralized against spreadsheet formula injection, and a UTF-8 BOM is included so Excel displays special characters cleanly.

---

## Testing

1. **API Testing (Postman):** Import `docs/postman/LotWise_API.postman_collection.json` and follow `docs/postman/POSTMAN_TEST_GUIDE.md` to test authentication, validation errors, CRUD operations, history attribution, and CSV downloads.
2. **End-to-End Manual QA:** Follow `docs/QA_CHECKLIST.md` to verify multi-admin attribution, dashboard counts, map status colors, CSV sync, and responsive desktop/tablet/mobile layouts.

---

## Screenshots

> **How to add your screenshots:**
> 1. Run the app locally and take screenshots of each screen below (using Windows `Win + Shift + S`).
> 2. Save the images inside `docs/screenshots/` using the exact filenames below.
> 3. Commit and push the images to GitHub—the links below will render automatically.

### 1. Login & Administrator Sign-Up
![Login Screen](docs/screenshots/01-login.png)

### 2. Dashboard (KPI Cards, Availability Breakdown & Recent Activity)
![Dashboard Screen](docs/screenshots/02-dashboard.png)

### 3. Interactive Block-Based Lot Map
![Lot Map Screen](docs/screenshots/03-lot-map.png)

### 4. Property Records (Search, Filters & Add/Edit Modal)
![Property Records Screen](docs/screenshots/04-properties.png)

### 5. Actor-Attributed Activity History
![Activity History Screen](docs/screenshots/05-history.png)