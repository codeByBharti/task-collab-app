# TaskCollab — Task & Team Collaboration Management

Full-stack task and team collaboration web application built with **React (Vite)**, **Node.js/Express**, and **MongoDB Atlas**, featuring JWT authentication, role-based access control (RBAC), project membership management, and real-time dashboard analytics.

---

## Features by Role

- **Admin:** Manage all users (search, filter, change role, activate/deactivate — cannot demote or deactivate self); create, view, edit, and delete any project or task; assign a Manager as project owner.
- **Manager:** Create projects (automatically owned by self); view, edit, and delete only own projects (including admin-assigned projects); add/remove project members; create, assign, edit, and delete tasks only inside own projects.
- **Team Member (`member`):** View only projects they belong to and tasks assigned to them; update **only the status** (`todo` / `in-progress` / `completed`) of tasks assigned to them; cannot create or delete projects or tasks.
- **In-App Notifications (All Roles):** Bell icon with unread count badge (`9+` cap), dropdown preview of latest 10 items, `/notifications` page with All/Unread filter, mark as read / mark all as read, delete, and 30-second background polling (pauses when tab is hidden).

*(Public registration always creates accounts with role `member`.)*

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router, Axios, Context API, Tailwind CSS v4, Recharts, Lucide React
- **Backend:** Node.js, Express 5, Mongoose 9, MongoDB Atlas, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `morgan`
- **Testing:** Jest, Supertest, `mongodb-memory-server`

---

## Architecture

```mermaid
flowchart LR
    Client["React + Vite Client (/client)"] -->|Axios + Bearer JWT| API["Express REST API (/server)"]
    API -->|Middleware| Auth["JWT Auth & RBAC Guards"]
    Auth -->|Mongoose ODM| DB[("MongoDB Atlas")]
```

---

## Folder Structure

```text
/
├── .gitignore
├── README.md
├── client/                  # Vite + React frontend
│   ├── .env.example
│   ├── vercel.json          # SPA rewrite config for Vercel
│   └── src/
│       ├── api/             # Axios instance & API modules
│       ├── components/      # common/, layout/, projects/, tasks/
│       ├── context/         # AuthContext, ToastContext
│       ├── hooks/           # useAuth, useToast, useDebounce
│       ├── pages/           # Login, Register, Dashboard, Projects, Tasks, Users, 403, 404
│       ├── routes/          # AppRoutes, ProtectedRoute, RoleRoute
│       └── utils/           # constants, error, formatters, storage, validators
├── server/                  # Express + Mongoose backend
│   ├── .env.example
│   ├── jest.config.js
│   ├── scripts/seed.js      # Idempotent DB seed script
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── controllers/     # auth, user, project, task, dashboard
│   │   ├── middleware/      # auth, authorize, validate, errorHandler
│   │   ├── models/          # User, Project, Task
│   │   ├── routes/          # auth, user, project, task, dashboard
│   │   ├── utils/           # ApiError, asyncHandler, permissions, queryHelpers, token
│   │   ├── validators/      # express-validator schemas
│   │   ├── app.js           # Express app (exported for tests)
│   │   └── server.js        # DB connect & HTTP server bootstrap
│   └── tests/               # Jest + Supertest integration tests
└── docs/
    ├── REQUIREMENTS.md
    ├── SITEMAP_AND_USER_FLOW.md
    ├── WIREFRAMES.md
    ├── ER_DIAGRAM.md
    ├── API_DOCUMENTATION.md
    ├── TEST_CASES.md
    ├── TEST_RESULTS.md
    ├── DEPLOYMENT.md
    └── screenshots/         # Place UI screenshots here (*.png)
```

---

## Prerequisites

- **Node.js** >= 18
- **npm** >= 9
- **MongoDB Atlas** cluster (or local MongoDB URI)

---

## Setup & Local Run

### 1. Clone & Install Dependencies
```bash
git clone <your-repo-url>
cd "DevTech Assignment 1"

# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### 2. Configure Environment Variables

Copy `server/.env.example` → `server/.env` and `client/.env.example` → `client/.env`. Never commit `.env` files.

| File | Variable | Description |
| --- | --- | --- |
| `server/.env` | `PORT` | Backend server port (default `5000`) |
| `server/.env` | `NODE_ENV` | Environment mode (`development`, `production`, `test`) |
| `server/.env` | `MONGO_URI` | MongoDB Atlas connection string (include `/taskcollab`) |
| `server/.env` | `JWT_SECRET` | Secret key used to sign and verify JWT tokens |
| `server/.env` | `JWT_EXPIRES_IN` | Token lifetime (e.g. `1d`) |
| `server/.env` | `CLIENT_URL` | Allowed frontend origin for CORS (e.g. `http://localhost:5173`) |
| `server/.env` | `SEED_ADMIN_EMAIL` | Optional email for the seeded Admin account |
| `server/.env` | `SEED_ADMIN_PASSWORD` | Optional password for the seeded Admin account (generated once if blank) |
| `client/.env` | `VITE_API_URL` | Backend API base URL (e.g. `http://localhost:5000/api`) |

### 3. Seed Demo Data (Idempotent)
```bash
cd server
npm run seed
```
*(Use `npm run seed -- --reset-admin` only if you need to reset the admin password.)*

### 4. Run Server & Client
```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server && npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client && npm run dev
```

---

## Demo Accounts (Demo Only)

Shared password for **demo manager and member accounts only:** `Demo@12345`

| Role | Email |
| --- | --- |
| Manager | `manager1@taskcollab.demo` |
| Manager | `manager2@taskcollab.demo` |
| Member | `member1@taskcollab.demo` |
| Member | `member2@taskcollab.demo` |
| Member | `member3@taskcollab.demo` |
| Member | `member4@taskcollab.demo` |

*(Admin credentials are not listed in this README; configure them via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `server/.env`.)*

---

## Running Tests

```bash
cd server && npm test
```

See [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md) for the latest recorded test run summary.

---

## Documentation

- [Requirements & Permission Matrix](docs/REQUIREMENTS.md)
- [Sitemap & User Flows](docs/SITEMAP_AND_USER_FLOW.md)
- [UI Wireframes](docs/WIREFRAMES.md)
- [ER Diagram](docs/ER_DIAGRAM.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Test Cases](docs/TEST_CASES.md)
- [Test Results](docs/TEST_RESULTS.md)
- [Deployment Guide](docs/DEPLOYMENT.md)

---

## Screenshots

Place screenshots inside `docs/screenshots/`:
- `docs/screenshots/login.png` — Login page
- `docs/screenshots/dashboard.png` — Role-scoped dashboard with chart & KPI cards
- `docs/screenshots/projects.png` — Projects list & filters
- `docs/screenshots/project-details.png` — Project details, members, and status board
- `docs/screenshots/tasks.png` — Tasks list with inline status updates
- `docs/screenshots/users.png` — Admin User Management
- `docs/screenshots/mobile.png` — Mobile responsive layout with hamburger drawer

---

## Live URLs

- **Frontend:** TBD
- **Backend:** TBD

---

## Known Limitations

- Render free tier services spin down when idle (cold-start delay on first request).
- No email notifications (e.g., for task assignments or overdue reminders).
- No file attachments or comments thread on tasks.
- In-app notifications use 30-second HTTP polling rather than real-time push.
- Jest 30's VM sandbox has a known handshake incompatibility with `mongodb` driver `Map` metadata against MongoDB 8.3.16 (documented in `docs/TEST_RESULTS.md`).

## Future Improvements

- Real-time updates via WebSockets (Socket.io) for notifications and task board changes.
- Task comments, activity history log, and file attachments.
- Email/in-app notifications for assignments and upcoming due dates.
- Migrate backend test runner to `node --test` or pin `mongodb-memory-server` to MongoDB 7.x for green local CI runs.

---

## AI Assistance Disclosure

AI tools (**Antigravity**) were used to assist code generation, documentation drafting, and troubleshooting during development. All code, security rules, and architectural decisions were reviewed, tested, and understood by the author.
