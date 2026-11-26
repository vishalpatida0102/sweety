# Sweety – Blood Glucose Tracker

Sweety is a small web app for a diabetes patient. You can record up to 4 blood glucose readings a day and see daily, month-to-date and previous-month reports.

**Stack:** React (Vite) · Node.js + Express 5 · PostgreSQL · JWT auth with bcrypt · Jest + Supertest · Vitest + React Testing Library · Recharts

## Features

**Required**
- Sign up and log in (passwords hashed with bcrypt). Each user sees only their own readings.
- Add, view, edit and delete readings: date, time slot (Morning (fasting), After breakfast, After lunch, After dinner) and value in mg/dl.
- Validation, with clear messages in the UI:
  | Rule | Message |
  |---|---|
  | Value is required | Please enter a glucose value. |
  | Whole number 40–600 | Value must be between 40 and 600 mg/dl. |
  | One reading per slot per day | You already have an After lunch reading for this date. |
  | Max 4 readings per day | You can add only 4 readings per day. |
  | No future dates | Date cannot be in the future. |
- Reports: highest, lowest, average (1 decimal) and count for **Daily**, **Month-to-date** and **Previous month**. The daily report also lists each reading with its slot. A friendly empty state shows when there is no data.

**Bonus (all done)**
- Pagination on `GET /api/readings?page=1&limit=20`
- Line chart of the month (daily highest / average / lowest), built with Recharts
- Frontend tests for the reading form (React Testing Library)
- Doctor role: a doctor sees reports only for patients who shared them

## Project structure

```
.
├── docker-compose.yml      # PostgreSQL for local development
├── db-init/                # creates the test database on first start
├── server/                 # Express API
│   ├── db/schema.sql       # tables + constraints
│   ├── scripts/            # migrate.js, seed.js
│   ├── src/
│   │   ├── routes/         # auth, readings, reports, doctor
│   │   ├── services/       # business logic + SQL
│   │   ├── middleware/     # auth (JWT), error handler
│   │   └── utils/          # dates, slots, helpers
│   └── tests/              # unit/ + integration/
└── client/                 # React app
    └── src/
        ├── api/            # fetch wrapper
        ├── context/        # AuthContext
        ├── components/     # ReadingForm, ReportCard, GlucoseChart, ...
        ├── pages/          # Auth, Readings, Reports, Settings, Doctor
        └── utils/          # validation + formatting
```

## 1. Install

Requirements: **Node.js 20+** and **PostgreSQL 14+**. If you don't have Postgres, Docker works too.

```bash
git clone <your-repo-url> sweety
cd sweety
cd server && npm install
cd ../client && npm install
```

## 2. Set up the database

### Option A – Docker (easiest)

From the project root:

```bash
docker compose up -d
```

This starts PostgreSQL on port 5432 with user/password `sweety`/`sweety`. It creates two databases: `sweety` for the app and `sweety_test` for the tests.

### Option B – Your own PostgreSQL

```sql
CREATE USER sweety WITH PASSWORD 'sweety';
CREATE DATABASE sweety OWNER sweety;
CREATE DATABASE sweety_test OWNER sweety;
```

### Create tables and demo data

```bash
cd server
cp .env.example .env        # Windows: copy .env.example .env
# edit .env if your database URL is different, and set a real JWT_SECRET
npm run db:migrate          # creates the tables
npm run db:seed             # demo patient + doctor with ~2 months of readings
```

Demo accounts created by the seed:

| Role | Email | Password |
|---|---|---|
| Patient | demo@sweety.app | Demo@1234 |
| Doctor | doctor@sweety.app | Doctor@1234 |

The demo patient is already linked to the demo doctor. You can re-run the seed at any time; it resets these two accounts.

## 3. Run

In two terminals:

```bash
# Terminal 1 – API on http://localhost:5000
cd server
npm run dev

# Terminal 2 – React app on http://localhost:5173
cd client
cp .env.example .env        # optional, the default works
npm run dev
```

Open http://localhost:5173. In development, Vite forwards `/api` requests to the Express server.

## 4. Run the tests

```bash
# Server: unit tests + API integration tests (uses TEST_DATABASE_URL, which is wiped)
cd server
npm test
npm run test:unit           # only the unit tests, no database needed

# Client: React Testing Library tests
cd client
npm test
```

What the tests cover:
- **Unit tests:** every validation rule and boundary (40, 600, decimals, invalid dates, future dates), and the report date ranges (including January → December and leap years).
- **API tests:** sign up / log in (checks a bcrypt hash is stored, not the password), all five validation messages, editing without clashing with itself, users can't see each other's readings, pagination, report calculations against known data, and doctor access rules.
- **Form tests:** error messages appear, valid data is submitted as numbers, and server errors (like a duplicate slot) are shown.

## Environment variables

`server/.env.example`

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `DATABASE_URL` | PostgreSQL connection string for the app |
| `TEST_DATABASE_URL` | Separate database for tests (**wiped on every test run**) |
| `JWT_SECRET` | Secret used to sign login tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `CLIENT_ORIGIN` | React app URL, allowed by CORS |
| `APP_TIMEZONE` | Time zone that decides what "today" is (default `Asia/Kolkata`) |

`client/.env.example`

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API base URL (default `/api`, proxied in development) |

## API

All routes except register/login need `Authorization: Bearer <token>`.

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password, role? }` → `{ user, token }` |
| POST | `/api/auth/login` | `{ email, password }` → `{ user, token }` |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/auth/me/doctor` | Patient shares reports: `{ doctorEmail }` (empty to stop sharing) |
| GET | `/api/readings?page=&limit=&from=&to=` | Paginated list, newest first |
| POST | `/api/readings` | `{ date, slot, value }` |
| GET / PUT / DELETE | `/api/readings/:id` | One reading (only your own) |
| GET | `/api/reports?date=YYYY-MM-DD` | `{ daily, monthToDate, monthly }` |
| GET | `/api/doctor/patients` | Doctor: assigned patients |
| GET | `/api/doctor/patients/:id/reports?date=` | Doctor: a patient's reports |

Slots: `morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`.

Errors look like `{ "message": "...", "errors": { "value": "..." } }`, using status 400 for validation, 401/403 for auth and 409 for per-day rules.

## Screenshots

Screenshots are in [`docs/screenshots/`](docs/screenshots/). A 2-minute demo video is at [`docs/screenshots/sweety-demo.webm`](docs/screenshots/sweety-demo.webm) (download it and open it in Chrome or VLC).

## Notes

### Assumptions
- **"Today" and the future-date rule.** The server decides what today is in `APP_TIMEZONE` (default India time), so the result doesn't depend on where the server runs. The browser also checks against its local date for instant feedback. Near midnight the two can differ; the server is the final authority.
- **Order of the per-day checks.** There are 4 slots and one reading per slot, so a 5th reading would always also be a duplicate. When a day already has 4 readings, the app shows "You can add only 4 readings per day." because it is the more helpful message. Otherwise it shows the duplicate-slot message.
- **"Monthly" means the whole previous calendar month** relative to the selected date (selected 15 Oct → 1–30 Sep), as in the brief. In January it is December of the previous year.
- **Decimals** (e.g. `120.5`) get their own message: "Value must be a whole number (no decimals)." Non-numbers get the range message.
- **Average** is rounded in SQL with `ROUND(AVG(value), 1)`.
- **Doctor role:** anyone can sign up as a doctor. A patient links a doctor by entering the doctor's email in Settings. A doctor gets read-only access to reports of linked patients. For another patient's id, the API returns 404, so a doctor can't find out which ids exist.
- The colours for low / normal / high (below 70 / 70–180 / above 180) are only a visual hint, not medical advice.
- Dates are stored as `DATE` and passed around as `YYYY-MM-DD` strings, so a reading can't shift to another day because of time zones.

### Design choices
- Business rules sit in `server/src/services`. Validation that needs no database (`readingValidation.js`) is a pure function, which makes it easy to unit-test.
- The database also enforces the rules: `UNIQUE (user_id, reading_date, slot)` and `CHECK (value BETWEEN 40 AND 600)`. If two requests race, the unique-constraint error is turned into the same friendly message.
- Every reading query filters by `user_id` from the token, so users never see each other's data.

### What I'd improve with more time
- Store the token in an httpOnly cookie instead of `localStorage`, and add refresh tokens and rate limiting on login.
- Use a proper migration tool (e.g. node-pg-migrate) instead of one idempotent `schema.sql`.
- Let a doctor accept or decline patient links, and add doctor notes.
- Add a reading time and notes (meal, medication), and CSV/PDF export of reports.
- Add end-to-end tests (Playwright), CI with GitHub Actions, and deployment.
- Code-split the chart library to make the first page load smaller.
