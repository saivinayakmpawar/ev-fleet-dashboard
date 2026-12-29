# EV Fleet Dashboard

A full-stack electric-vehicle fleet telematics dashboard: live vehicle status, map
tracking, historical telemetry charts, a rule-based alerting engine, automatic
trip detection, CSV exports, and role-based access control.

[![CI](https://github.com/saivinayakmpawar/ev-fleet-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/saivinayakmpawar/ev-fleet-dashboard/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
![Node 22+](https://img.shields.io/badge/node-22%2B-brightgreen)

> **Demonstration project.** The included fleet simulator produces clearly
> labeled **synthetic data only** — no part of this system connects to, or
> claims to represent, real vehicles. Alert thresholds are configurable
> development defaults, **not manufacturer-approved safety limits**.

| Overview | Alerts |
|---|---|
| ![Fleet overview](docs/screenshots/overview.png) | ![Alerts](docs/screenshots/alerts.png) |
| **Live tracking** | **Vehicle detail** |
| ![Live tracking](docs/screenshots/live-tracking.png) | ![Vehicle detail](docs/screenshots/vehicle-detail.png) |

All screenshots were captured from this application running against a real
PostgreSQL database with the bundled synthetic simulator generating live
telemetry. (These screenshots are from an earlier version of the demo data, and their map
tiles are blank. Retake them after reseeding.)

---

## 1. Tech stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React 19 + TypeScript + Vite, React Router v7, Leaflet / React-Leaflet, Recharts, CSS Modules |
| Backend    | Node.js + Express + TypeScript, Zod validation, JWT auth, bcrypt |
| Database   | PostgreSQL (designed for **Neon**), data model documented in `prisma/schema.prisma` |
| Simulator  | Node.js + TypeScript, posts synthetic telemetry to the ingest API |
| Testing    | Backend: Vitest + Supertest (56 tests). Frontend: Vitest + React Testing Library (23 tests) |

---

## 2. Project layout

```
ev-fleet-dashboard/
├── backend/           Express API + data model + SQL migrations
│   ├── prisma/
│   │   ├── schema.prisma            Data model reference
│   │   ├── migrations/              SQL migrations
│   │   └── seed.ts                  Seeds demo vehicles + login users
│   ├── scripts/migrate.ts           Migration runner
│   ├── src/
│   │   ├── config/                  env loading, alert thresholds
│   │   ├── controllers/, routes/    REST API surface
│   │   ├── services/                business logic (telemetry, alerts, trips, auth, CSV)
│   │   ├── middleware/              auth (JWT + RBAC), validation, error handling
│   │   └── types/enums.ts           shared enums
│   └── tests/                       Vitest + Supertest integration tests
├── frontend/           React + Vite dashboard
│   └── src/
│       ├── pages/                   Overview, Vehicles, Live Tracking, Analytics,
│       │                            Alerts, Trips/Reports, Settings
│       ├── components/              layout, map, UI kit, vehicle illustrations
│       ├── context/AuthContext.tsx  session state
│       └── api/client.ts            typed fetch wrapper
├── simulator/           Synthetic fleet data generator
└── README.md            (this file)
```

---

## 3. Prerequisites

- **Node.js 22.12+** and **npm**
- **A PostgreSQL database.** For production use this project is built against
  [Neon](https://neon.tech) (serverless Postgres); any standard Postgres 14+
  database works identically, including a local one for development.
- `psql` (the Postgres client) if you want to run the SQL migration by hand
  instead of (or in addition to) the Node migration runner.

---

## 4. Installation

```bash
git clone https://github.com/saivinayakmpawar/ev-fleet-dashboard.git
cd ev-fleet-dashboard
```

Each package (`backend`, `frontend`, `simulator`) has its own
`package.json` — install each separately:

```bash
cd backend
npm install
cd ../frontend
npm install
cd ../simulator
npm install
```

(PowerShell on Windows doesn't support `&&` as a command separator by
default — run each `cd`/`npm install` on its own line as shown above, or
use Git Bash / PowerShell 7+ if you prefer chaining commands.)

---

## 5. Environment variables

Copy each `.env.example` to `.env` and fill in real values. **Never commit
`.env` files** — they're already covered by `.gitignore`.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp simulator/.env.example simulator/.env
```

### `backend/.env`

| Variable | Purpose | Example |
|---|---|---|
| `DATABASE_URL` | Postgres connection string | `postgresql://user:pass@ep-xxxx.neon.tech/ev_fleet?sslmode=require` (Neon) |
| `JWT_SECRET` | Signs auth tokens — generate with `openssl rand -base64 48` | — |
| `JWT_EXPIRES_IN` | Access token lifetime | `1h` |
| `PORT` | API port | `4000` |
| `CORS_ORIGIN` | Comma-separated allowed origins | `http://localhost:5173` |
| `NODE_ENV` | `development` \| `production` \| `test` | `development` |
| `INGEST_API_KEY` | Shared key senders must pass to `/api/ingest`; set it on any deployed server, and use the same value in `simulator/.env` | — |
| `OFFLINE_AFTER_SECONDS` | Vehicle considered offline after this many seconds of silence | `30` |
| `STALE_AFTER_SECONDS` | Vehicle considered "stale" (must be < `OFFLINE_AFTER_SECONDS`) | `10` |
| `LOGIN_RATE_LIMIT_WINDOW_MS` / `LOGIN_RATE_LIMIT_MAX` | Login rate limiting | `900000` / `10` |
| `ALERT_LOW_SOC_PERCENT`, `ALERT_HIGH_BATTERY_TEMP_C`, `ALERT_HIGH_MOTOR_TEMP_C`, `ALERT_MAX_JUMP_KM` | Configurable alert thresholds (optional; sensible defaults are used if unset). **These are demo defaults, not certified safety limits.** | — |

`backend/.env.test` is already set up to point at a separate `ev_fleet_test`
database so running tests never touches your development data.

### `frontend/.env`

| Variable | Purpose | Example |
|---|---|---|
| `VITE_API_URL` | Base URL of the backend API | `http://localhost:4000` |

### `simulator/.env`

| Variable | Purpose | Example |
|---|---|---|
| `API_URL` | Backend ingest endpoint base URL | `http://localhost:4000` |
| `VEHICLE_COUNT` | Number of simulated vehicles | `8` |
| `TICK_MS` | Telemetry interval per vehicle, in ms | `1000` |

---

## 6. Database access

The backend queries PostgreSQL directly with `pg`. `backend/prisma/schema.prisma`
documents the data model, and `npm run db:migrate` applies the SQL in
`backend/prisma/migrations/`.

---

## 7. Database setup

With `DATABASE_URL` pointing at your Neon (or other Postgres) database:

```bash
cd backend
npm run db:migrate   # applies prisma/migrations/*/migration.sql, tracked in a _migrations table
npm run db:seed      # seeds 8 demo vehicles + 2 login users
```

`npm run db:migrate` is idempotent — running it again just reports
"up to date" rather than re-applying anything.

Seeded accounts (seeded by `npm run db:seed` — **change these before any
real deployment**):

| Role   | Email                       | Password     |
|--------|------------------------------|--------------|
| ADMIN  | `admin@fleetdemo.local`      | `Admin123!`  |
| VIEWER | `viewer@fleetdemo.local`     | `Viewer123!` |

### Setting up the test database

The test suite expects a **separate** database (`backend/.env.test` points
at `ev_fleet_test` by default, so tests never touch your dev data). Create
it and apply the same migration:

```bash
# create the database (name must match DATABASE_URL in backend/.env.test)
createdb ev_fleet_test   # or: psql -c "CREATE DATABASE ev_fleet_test;"

# apply the migration to it
NODE_ENV=test npm --prefix backend run db:migrate
```

---

## 8. Running the app

Open three terminals:

```bash
# 1. Backend API (http://localhost:4000)
cd backend
npm run dev

# 2. Frontend (http://localhost:5173)
cd frontend
npm run dev

# 3. (optional) Fleet simulator — generates live synthetic telemetry
cd simulator
npm start
```

Visit `http://localhost:5173` and sign in with one of the seeded accounts
above. Without the simulator running, vehicles will simply show "no
telemetry received yet" until data arrives — nothing is faked on the
frontend.

---

## 9. Running the tests

```bash
# Backend: 56 integration tests (Vitest + Supertest) against a real
# Postgres test database — auth, RBAC, telemetry ingestion/validation,
# alert rules (raise/dedupe/auto-resolve), trip detection, CSV export
# escaping, vehicle & user management.
cd backend
npm test

# Frontend: 23 tests (Vitest + React Testing Library) — the API client's
# auth-header/token/error handling, the communication-status thresholds,
# route protection/redirects, the login form, and status-pill rendering.
cd frontend
npm test
```

---

## 10. Production builds

```bash
cd backend && npm run build   # tsc -> backend/dist
cd frontend && npm run build  # tsc -b && vite build -> frontend/dist
```

The frontend build code-splits Leaflet and Recharts into separate chunks
(loaded only on the pages that use them), keeping the main bundle well
under Vite's default chunk-size warning threshold.

---

## 11. API overview

All endpoints are prefixed `/api`. Protected endpoints require
`Authorization: Bearer <token>` from `POST /api/auth/login`.

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/api/auth/login` | — | returns `{ token, user }` |
| GET | `/api/auth/me` | any | current session's user |
| GET | `/api/fleet` | any | fleet summary + per-vehicle status |
| GET | `/api/vehicles` | any | list vehicles |
| POST | `/api/vehicles` | **ADMIN** | create a vehicle |
| GET | `/api/vehicles/:id` | any | vehicle detail + latest telemetry |
| GET | `/api/vehicles/:id/history` | any | historical telemetry (query: `from`, `to`, `limit`) |
| GET | `/api/vehicles/:id/history/export` | any | same, as CSV |
| POST | `/api/ingest` | requires `x-api-key` when `INGEST_API_KEY` is set | validated telemetry ingest |
| GET | `/api/alerts` | any | filterable, paginated |
| GET | `/api/alerts/export` | any | CSV |
| POST | `/api/alerts/:id/acknowledge` | **ADMIN** | |
| POST | `/api/alerts/:id/resolve` | **ADMIN** | |
| GET | `/api/trips` | any | filterable, paginated |
| GET | `/api/trips/export` | any | CSV |
| GET | `/api/users` | **ADMIN** | |
| POST | `/api/users` | **ADMIN** | create a user |

Role checks (`requireRole`) run **server-side**, in Express middleware,
before the request body is even validated — not just hidden in the UI. See
`backend/src/middleware/auth.ts`.

### Data model notes

- **Latest vs. historical telemetry** are deliberately separate:
  `latest_telemetry` (one row per vehicle, upserted) powers live views;
  `telemetry_readings` (append-only) powers history/charts/CSV export.
- **Communication status** (`online` / `stale` / `offline`) is computed at
  read time from "now − last received", never stored — it's always
  accurate regardless of polling interval. **Operating status**
  (`MOVING` / `STOPPED` / `CHARGING` / `FAULTED`) is a separate concept:
  derived from the vehicle's own reported speed/charging/fault state, and
  independent of whether we can currently hear from it.
- **Trips** are detected from operating-status transitions
  (`STOPPED→MOVING` opens a trip, `MOVING→STOPPED` closes it), with
  distance from the odometer delta and duration from wall-clock time
  between readings. Every trip is persisted with `isEstimated: true` and
  surfaced that way in the UI — this is a reasonable approximation, not a
  GPS-integrated distance calculation.
- **Alert thresholds** (`config/thresholds.ts`) are environment-configurable
  demo defaults, explicitly commented and documented as such — never
  described anywhere as manufacturer-approved safety limits.
- **Abnormal GPS jumps** (an implausible position change between two
  readings) raise an `ABNORMAL_TELEMETRY` alert that stays open until
  someone acknowledges or resolves it.

---

## 12. Common errors

| Symptom | Cause / fix |
|---|---|
| `Missing required environment variable: DATABASE_URL` | You haven't copied `.env.example` to `.env` in `backend/`, or forgot to set `DATABASE_URL`. |
| `ECONNREFUSED` connecting to Postgres | Postgres isn't running, or `DATABASE_URL` host/port is wrong. For Neon, make sure you copied the **pooled** connection string and included `?sslmode=require`. |
| Login returns `401` for the seeded accounts | You haven't run `npm run db:seed` yet, or you're pointed at a different database than the one you seeded. |
| `POST /api/ingest` returns `400 Unknown vehicle identifier` | The simulator/device is sending a `vehicleCode` that doesn't exist yet — register the vehicle first (`POST /api/vehicles` as ADMIN) or reseed. |
| Frontend shows "Network error" / can't reach API | Check `VITE_API_URL` in `frontend/.env` matches where the backend is actually listening, and that `CORS_ORIGIN` in `backend/.env` includes the frontend's origin. |
| `npm test` (backend) fails with connection errors | `ev_fleet_test` database doesn't exist yet or hasn't been migrated — see §7 "Setting up the test database". |
| Vite build warns about chunk size | Shouldn't happen on current `main` — Leaflet/Recharts are already code-split per page. If you add a new heavy dependency to a page, consider `React.lazy()`-loading that page too. |

### Windows-specific notes

- Use PowerShell or Git Bash rather than `cmd.exe` for the `cp`/`npm run`
  commands above — `cmd.exe` doesn't support `cp`.
- `openssl` (for generating `JWT_SECRET`) ships with Git for Windows; if it's
  not on your `PATH`, use `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"` instead.
- If `psql`/`createdb` aren't on your `PATH`, they're in the PostgreSQL
  install directory's `bin/` folder (e.g.
  `C:\Program Files\PostgreSQL\16\bin`), or you can create the test database
  from a GUI tool (pgAdmin) / your Neon dashboard instead.
- Long path issues are unlikely here, but if `npm install` complains about
  path length, enable long paths (`git config --system core.longpaths true`)
  or move the project closer to your drive root.

---

## 13. Deployment preparation (future work)

This project was deliberately **not deployed** as part of this delivery (per
the original requirements). When you're ready to deploy:

1. **Database**: point `DATABASE_URL` at your real Neon database/branch; run
   `npm run db:migrate` against
   it before first boot.
2. **Secrets**: generate a fresh `JWT_SECRET`; never reuse the dev one.
   Set `NODE_ENV=production`.
3. **Backend**: `npm run build && npm start` (serves `dist/server.js`); put
   it behind HTTPS (a platform load balancer, or a reverse proxy like
   Caddy/nginx with a cert).
4. **Frontend**: `npm run build` produces static files in `frontend/dist/`
   — deploy to any static host/CDN. Set `VITE_API_URL` to the backend's
   public HTTPS URL **before** building (it's baked in at build time).
5. **CORS**: set `CORS_ORIGIN` on the backend to the frontend's real
   deployed origin.
6. **Simulator**: only run this against a non-production database, or don't
   run it at all in production — it exists for demos only and every record
   it produces is tagged `isSimulated: true`.
7. Change the seeded demo passwords (or remove the seed step entirely) before
   any real users touch the system.

---

## 14. Continuous Integration

`.github/workflows/ci.yml` runs on every push and pull request to `main`:

- **backend** — spins up a real PostgreSQL 16 service container, applies
  the migration, typechecks, runs all 56 backend tests, builds, and
  audits dependencies.
- **frontend** — typechecks, runs all 23 frontend tests, builds, and
  audits dependencies.
- **simulator** — typechecks.

The badge at the top of this file reflects the real, current status of
that workflow — not a static image.

---

## 15. Development

```bash
# Backend
cd backend
npm run dev        # dev server with hot reload (tsx watch)
npm test           # 56 tests
npm run build      # production build -> dist/

# Frontend
cd frontend
npm run dev        # Vite dev server with HMR
npm test           # 23 tests
npm run build      # production build -> dist/
npm run lint       # oxlint

# Simulator
cd simulator
npm start           # generates synthetic telemetry against the backend
```

Contributions, issues, and suggestions are welcome — open an issue or a
pull request.

## License

MIT — see [LICENSE](LICENSE).
