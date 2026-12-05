# LotWise — Professor Demonstration Guide (3–5 Minutes)

Use this script to walk your professor through LotWise smoothly and answer technical questions with confidence.

---

## Pre-Demo Checklist (Do 2 Minutes Before Presenting)
- [ ] MySQL Server is running and `lotwise_db` contains Blocks A–C and the seeded sample properties.
- [ ] Backend terminal (`server/`) is running `npm run dev` and `http://localhost:5000/api/health` returns `"status": "ok"`.
- [ ] Frontend terminal (`client/`) is running `npm run dev` at `http://localhost:5173`.
- [ ] You know your local `ADMIN_SIGNUP_CODE` from `server/.env` (keep `server/.env` closed on screen during the demo).
- [ ] Browser starts logged out on `/login` so you can demonstrate authentication from scratch.

---

## 3–5 Minute Live Demonstration Sequence

### Minute 0:00 – 0:45 | Project Intro & Multi-Admin Sign-Up
1. **Introduce LotWise:** *"LotWise is an administrator-facing classroom prototype for managing subdivision lots and houses, built with React, Express, and MySQL."*
2. On `/signup`, create **Admin 1** (e.g., `Admin One`, `admin1@example.com`) using your local registration code. Mention that the registration code is validated strictly on the Express server (`server/.env`) and never exposed to React.
3. Log in as **Admin 1** and point out their name in the top header.
4. Briefly sign up a second account (**Admin 2**, e.g., `Admin Two`, `admin2@example.com`)—or log out and register Admin 2 right before Step 4 so both accounts appear in Activity History.

### Minute 0:45 – 1:30 | Dashboard & Interactive Lot Map
1. **Dashboard:** Point out the four dynamic KPI cards (**Total, Available, Reserved, Sold**), the availability breakdown percentages, and the **Recent Activity** feed—all calculated live from MySQL via `GET /api/dashboard/summary`.
2. **Lot Map:** Navigate to **Lot Map**. Explain that Blocks A, B, and C and every lot tile are generated dynamically from database records, never hard-coded in JSX.
3. Click any lot tile to open its details panel and show that status is indicated by both color (green/amber/red) and text.

### Minute 1:30 – 3:00 | Full CRUD & Multi-Admin Audit Attribution
1. **Create (as Admin 1):** Go to **Property Records** → click **Add Property** → create a new Vacant Lot (e.g., Block A, Lot `99`, ₱1,800,000, `Available`). Point out that Vacant Lots allow house fields (floor area, bedrooms, bathrooms) to stay blank.
2. **Read / Filter:** Search for `A-99` or filter by **Block A** and **Available** to show backend query filtering.
3. **Switch Administrator:** Click **Logout**, then log in as **Admin 2**.
4. **Update & Status Change (as Admin 2):** Open `A-99` → click **Edit** → change status from `Available` to `Reserved` and save.
5. **Verify Sync:** Click **Lot Map** to show `A-99` is now amber (`Reserved`), and glance at **Dashboard** to confirm the Reserved count increased.
6. **Delete (as Admin 2):** Return to **Property Records** → click **Delete** on `A-99` → confirm deletion.

### Minute 3:00 – 4:15 | Activity History & Live CSV Export
1. **Activity History:** Open **Activity History**. Point out the three events for `A-99`:
   * `Created` attributed to **Admin 1**
   * `Status changed` (`Available` → `Reserved`) attributed to **Admin 2**
   * `Deleted` attributed to **Admin 2**—still readable even though `A-99` was deleted from `properties`!
2. **Download CSV:** Click **Download CSV** in the sidebar. Open the downloaded `subdivision_property_records.csv` in Excel/Notepad and confirm it reflects current database rows (`A-99` is absent, while all remaining properties include block and administrator names).

### Minute 4:15 – 5:00 | Architecture Recap & Scope Summary
Summarize the 3-tier flow:
*"React handles the UI and sends authenticated Axios requests with a Bearer JWT token → Express verifies the token, validates inputs, and runs MySQL transactions → MySQL stores the current inventory and immutable audit snapshots."*

---

## Simple Explanations You Can Say Aloud

* **React:** A JavaScript library for building the user interface out of reusable components (like stat cards, status badges, and modals) that automatically re-render when API data updates.
* **Express API:** Our Node.js backend server that listens for HTTP requests from React, enforces authentication and validation rules, talks to MySQL, and returns JSON or CSV responses.
* **MySQL:** Our relational database that stores structured tables (`users`, `blocks`, `properties`, `property_history`) as the single source of truth.
* **CRUD:** The four core data operations—**C**reate (`POST`), **R**ead (`GET`), **U**pdate (`PUT`), and **D**elete (`DELETE`)—mapped cleanly to REST endpoints.
* **Foreign Keys:** Database links between tables (such as `properties.block_id → blocks.id`) that keep data consistent. For audit history, we use `ON DELETE SET NULL` so deleting a property clears only the link without deleting the audit row.
* **Password Hashing (`bcryptjs`):** Before saving a user, the server scrambles their password into an irreversible hash so plaintext passwords are never stored in the database.
* **JWT Login (JSON Web Token):** When login succeeds, Express signs a digital token with a server-only `JWT_SECRET`. React attaches that token to protected requests so the server knows who is calling without asking for a password on every click.
* **Protected Routes:** On the backend, Express middleware rejects requests without a valid JWT (`401`). On the frontend, `ProtectedRoute` redirects unauthenticated users back to `/login`.
* **Audit Actor Attribution:** Every create, update, status change, and delete reads the administrator's identity directly from the verified JWT (`req.user`) on the server—never from a hidden form field that a user could fake.
* **Activity History:** A permanent log of what changed, when it changed, and who changed it, using name/email/code snapshots so historical records stay intact after deletions.
* **CSV Export:** An on-demand endpoint that queries MySQL live, formats and escapes each row safely, and streams a downloadable spreadsheet without maintaining a stale duplicate file.

---

## Likely Professor Questions & Truthful Answers

**Q1: Why did you store the JWT in `localStorage`? Isn't that insecure?**
> *"Yes, for a production commercial system we would store tokens in `HttpOnly`, `Secure`, `SameSite` cookies to defend against XSS scripts reading `localStorage`. We used `localStorage` here because this is an administrator-only classroom prototype and it keeps the Axios Bearer token flow straightforward to test in both React and Postman."*

**Q2: What happens to the audit history if someone deletes a property?**
> *"We wrap the delete in a MySQL transaction: first we insert a `deleted` row into `property_history` storing the `property_code` snapshot and the acting admin's name and email, then we delete the row from `properties`. Because the foreign key uses `ON DELETE SET NULL`, `property_id` becomes `NULL` while the history record stays intact."*

**Q3: How do you prevent someone from faking another administrator's name in Activity History?**
> *"The frontend never sends an actor ID or name when creating or editing a property. Our JWT middleware verifies the token signature, loads the user from MySQL into `req.user`, and the backend writes `req.user.id`, `full_name`, and `email` directly into the database."*

**Q4: Why is `ADMIN_SIGNUP_CODE` kept in `server/.env` instead of React?**
> *"Anything inside React is visible to anyone who opens browser DevTools. Keeping the registration code only in `server/.env` ensures only the backend checks it. For a real production company, we would replace a shared signup code with an admin-only invitation or approval workflow."*

**Q5: How do you keep the property update and its history log from going out of sync if an error happens halfway through?**
> *"We use MySQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`). If either the property write or the history insert fails, the entire transaction rolls back so we never end up with partial data."*

**Q6: Why didn't you save a `.csv` file inside the server folder?**
> *"A saved file could become outdated whenever someone edits or deletes a property. Generating the CSV on demand directly from MySQL guarantees every download matches the current inventory."*

---

## Implemented vs. Intentionally Out of Scope

| Implemented in LotWise | Intentionally Out of Scope |
| :--- | :--- |
| Administrator sign-up (registration-code gated) & JWT login | Public buyer accounts / customer portals |
| Protected backend APIs & React routes | Multi-role permissions (staff vs. manager vs. buyer) |
| Dynamic Dashboard counts & recent audit feed | Financial/revenue accounting, online payments, HOA billing |
| Block-based database-driven Lot Map | GPS/Google Maps or custom coordinate/CAD editor |
| Full Property CRUD with search, filters, & validation | Online lot booking/reservation checkout |
| Transaction-backed, actor-attributed Activity History | Real-time WebSockets / live push notifications |
| Live on-demand CSV export with escaping & UTF-8 BOM | Production cookie/refresh-token auth infrastructure |