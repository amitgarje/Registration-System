# ⚡ Quantum Hacks 2026 — QR Entry Management System

A production-ready, full-stack hackathon entry system with team registration, QR code generation, camera scanning, and a live admin dashboard.

---

## 📁 Project Structure

```
Registration system/
├── backend/
│   ├── config/
│   │   ├── db.js           # MySQL connection pool
│   │   └── multer.js       # File upload configuration
│   ├── controllers/
│   │   ├── registrationController.js
│   │   ├── verifyController.js
│   │   └── adminController.js
│   ├── routes/
│   │   ├── registration.js
│   │   ├── verify.js
│   │   └── admin.js
│   ├── uploads/            # Auto-created: profile images & QR codes
│   ├── .env                # Database credentials (edit this!)
│   ├── schema.sql          # MySQL schema + sample data
│   ├── server.js           # Express entry point
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/api.js       # Axios client
    │   ├── pages/
    │   │   ├── RegisterPage.jsx
    │   │   ├── ScannerPage.jsx
    │   │   └── AdminPage.jsx
    │   ├── App.jsx
    │   └── App.css
    ├── .env                 # Frontend API URL
    └── package.json
```

---

## 🛠️ Prerequisites

- **Node.js** v18+ — https://nodejs.org
- **MySQL** 8.0+ — https://dev.mysql.com/downloads/
- **npm** v9+

---

## ⚙️ Setup Instructions

### Step 1 — Database Setup

1. Open MySQL Workbench or your MySQL CLI
2. Run the schema file:
   ```sql
   source path/to/backend/schema.sql
   ```
   Or paste the contents of `schema.sql` into your MySQL client.

### Step 2 — Backend Configuration

Edit `backend/.env`:
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=quantum_hacks_db
FRONTEND_URL=http://localhost:5173
```

### Step 3 — Start the Backend

```bash
cd backend
npm install
npm run dev      # development (with nodemon auto-reload)
# OR
npm start        # production
```

Backend runs at: **http://localhost:5000**

### Step 4 — Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

## 🌐 Pages

| Page | URL | Description |
|------|-----|-------------|
| Registration | `http://localhost:5173/` | Team registration form + QR generation |
| Scanner | `http://localhost:5173/scan` | Camera QR scanner for event entry |
| Admin Dashboard | `http://localhost:5173/admin` | Stats, team list, scan logs |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/register` | Register a new team |
| `GET` | `/api/register` | List all teams (with `?search=`) |
| `GET` | `/api/register/:team_id` | Get a specific team |
| `POST` | `/api/verify` | Verify QR and mark check-in |
| `GET` | `/api/admin/stats` | Dashboard statistics |
| `GET` | `/api/admin/logs` | Scan history logs |
| `PATCH` | `/api/admin/reset/:team_id` | Reset check-in status |
| `DELETE` | `/api/admin/team/:team_id` | Delete a team |
| `GET` | `/api/health` | Health check |

### POST /api/register — Body (multipart/form-data)
```
team_name     string   required
email         string   required
phone         string   required (10 digits)
members       JSON     required "[{\"name\":\"Alice\"},{\"name\":\"Bob\"}]"
member_image_0  file   optional (leader photo)
member_image_1  file   optional
```

### POST /api/verify — Body (JSON)
```json
{ "qr_data": "{\"team_id\":\"uuid\",\"token\":\"uuid\"}" }
```

### Response statuses
- `success` — Entry allowed, check-in marked
- `already_checked_in` — Team has already entered
- `invalid` — QR does not match any team

---

## 🔐 Security

- QR codes contain UUID `team_id` + UUID `token` (not team names)
- Tokens are verified server-side against the database
- Duplicate entries prevented via `is_checked_in` flag
- All inputs validated on both frontend and backend
- File uploads restricted to images ≤ 5MB

---

## 🧪 Sample Test Data

The schema includes 2 sample teams:
- **Quantum Coders** — `quantum@test.com` — not checked in
- **Neural Ninjas** — `neural@test.com` — already checked in

To test the scanner, register a team through the form and use the downloaded QR.

---

## 🚀 Production Tips

1. Set `NODE_ENV=production` in backend `.env`
2. Use `PM2` to keep backend running: `pm2 start server.js`
3. Set `VITE_API_URL` in frontend `.env` to your server's public IP/domain
4. Build frontend: `npm run build` (serves from `dist/`)
5. Use Nginx or Caddy to serve frontend + proxy API requests
