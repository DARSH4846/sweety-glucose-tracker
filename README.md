# Sweety — Blood Glucose Tracker

A full-stack web application built with **Node.js, Express, PostgreSQL, and React** where patients can securely log up to 4 blood glucose readings per day and review daily, month-to-date, and previous-month reports.

---

## Features

### Core Requirements
- **Authentication:** Sign up (`name`, `email`, `password`), log in, and log out. Passwords are hashed with `bcrypt` (`10` salt rounds) and authenticated via JWT. Every patient sees and edits only their own readings.
- **Readings Management:** Add, view, edit, and delete readings across the 4 daily slots:
  - `Morning (fasting)`
  - `After breakfast`
  - `After lunch`
  - `After dinner`
- **Strict Validation (Backend + Frontend):**
  - Value required → `"Please enter a glucose value."`
  - Whole number between 40 and 600 → `"Value must be between 40 and 600 mg/dl."`
  - One reading per slot per day → `"You already have an <Slot> reading for this date."`
  - Maximum 4 readings per day → `"You can add only 4 readings per day."`
  - Future dates blocked → `"Date cannot be in the future."`
- **Reports:** Given any selected date (e.g. `15 Oct 2026`), displays **highest**, **lowest**, **average** (rounded to 1 decimal), and **reading count**, plus friendly empty states:
  - **Daily** (selected date + breakdown by time slot)
  - **Month-to-Date** (1st of month through selected date)
  - **Previous Month** (entire previous calendar month, including January → December)

### Bonus & Polish Implemented
- **Pagination:** `GET /api/readings?page=1&limit=20` with Previous/Next controls in the UI.
- **Interactive Charts (Recharts):** Daily glucose bar chart, period bar chart, and interactive glucose trend area chart (`7 Days`, `This Month`, `Last Month`).
- **Docker:** `docker-compose.yml` to launch PostgreSQL, the Express API, and the React frontend together.
- **Frontend Tests:** Vitest + React Testing Library tests for `ReadingForm` validation and submission.
- **Extras:** Daily 4-slot checkpoint tracker, Time-in-Range guide, date-range (`From` / `To`) filtering with **CSV, Excel (`.xlsx`), and PDF** export, delete confirmation, and editable patient profile with avatar photo upload.

---

## Tech Stack
- **Backend:** Node.js, Express, PostgreSQL (`pg`), `bcrypt`, `jsonwebtoken`
- **Frontend:** React 18, Vite, Recharts
- **Testing:** Jest + Supertest (API & DB integration), Vitest + React Testing Library (UI)

---

## Project Structure

```text
├── .env.example          # Environment variable template
├── server/
│   ├── src/
│   │   ├── config/       # Env loader & PostgreSQL pool
│   │   ├── db/           # schema.sql, init.js, seed.js
│   │   ├── middleware/   # JWT auth & error handler
│   │   ├── routes/       # authRoutes, readingRoutes, reportRoutes
│   │   └── services/     # Validation & report calculation logic
│   └── tests/            # Jest + Supertest API integration tests
└── client/
    └── src/
        ├── api/          # Fetch client with JWT support
        ├── components/   # AuthForm, ReadingForm, ReadingsList, ReportsSection, Charts, Profile
        ├── context/      # AuthContext
        ├── pages/        # Dashboard
        └── test/         # React Testing Library tests
```

---

## Setup & Installation

### 1. Prerequisites
- **Node.js** v18+
- **PostgreSQL** (running locally on port `5432`)

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the repository root and update your PostgreSQL password and `JWT_SECRET`:

```powershell
Copy-Item .env.example .env
```

> **Note:** If your PostgreSQL password contains `@` or other special URI characters, URL-encode them in `.env` (for example, `@` → `%40`).

### 3. Create Databases
Create the main and test databases in PostgreSQL:

```powershell
psql -U postgres -c "CREATE DATABASE sweety_db;"
psql -U postgres -c "CREATE DATABASE sweety_test_db;"
```

### 4. Install Dependencies

```powershell
cd server
npm install

cd ..\client
npm install
cd ..
```

### 5. Initialize Schema & Seed Demo Data

```powershell
cd server
npm run db:init
npm run seed
```

Demo login created by `seed.js`:
- **Email:** `demo@sweety.app`
- **Password:** `DemoPassword123!`

---

## Running the App

Start the backend API (`http://localhost:5000`) and frontend (`http://localhost:5173`) in two terminals:

**Terminal 1 — Backend:**
```powershell
cd server
npm run dev
```

**Terminal 2 — Frontend:**
```powershell
cd client
npm run dev
```

Open `http://localhost:5173` in your browser and click **Use demo account** (or sign up a new account).

---

## Running with Docker (Optional)

Start PostgreSQL, the Express API, and the React client with a single command:

```powershell
docker compose up --build -d
docker compose exec server npm run seed
```

Then open `http://localhost:5173` in your browser. To stop containers:

```powershell
docker compose down
```

---

## Running Tests

**Backend integration tests (uses `TEST_DATABASE_URL`):**
```powershell
cd server
npm test
```

**Frontend form tests (Vitest + React Testing Library):**
```powershell
cd client
npm test
```

---

## Notes (Assumptions & Improvements)

### Assumptions
1. **Calendar Date & Timezone Handling:** Dates are stored as PostgreSQL `DATE` (`YYYY-MM-DD`) and `pg` is configured (`types.setTypeParser(1082, v => v)`) to return raw `YYYY-MM-DD` strings so timezone conversions do not shift dates by a day. Both client and server validate "future date" against local calendar `YYYY-MM-DD`.
2. **4-Reading Daily Limit Check Order:** Because only 4 distinct slots exist per day, the backend checks `existingCount >= 4` before checking for duplicate slots so attempting to add a 5th reading on a full day returns `"You can add only 4 readings per day."` as expected.
3. **Reference Ranges:** The UI classifies readings using general patient tracking ranges (`< 70` Low, `70–140` Normal, `> 140` High) purely as visual guidance.
4. **Profile Avatars:** Uploaded profile photos are resized to `256×256` JPEG data URLs in the browser and stored in PostgreSQL (`users.avatar_url`) to avoid requiring external object storage in local setup.

### What I Would Improve With More Time
- Add configurable per-patient target glucose ranges and meal/medication notes per reading.
- Add automated email/in-app reminders for missed daily reading slots.
- Add Redis caching for report queries (invalidated on reading create/update/delete) and a BullMQ daily reminder worker.
- Add a doctor account view for monitoring assigned patients.
