# StagePass — Event Ticket Booking System

Local development setup instructions for running the PostgreSQL database, backend API, frontend app, database seed, and backend test suite.

## Prerequisites

- **Node.js** (v20 or higher) and **npm**
- **Docker** and **Docker Compose** (for running PostgreSQL locally)

---

## 1. Start PostgreSQL with Docker Compose

From the repository root, start the PostgreSQL container defined in `docker-compose.yml`:

```bash
docker compose up -d
```

This starts PostgreSQL 18 (`event-booking-postgres`) on `localhost:5433` with:

- **User:** `postgres`
- **Password:** `postgres`
- **Database:** `event_booking_dev`

Verify the container is healthy:

```bash
docker compose ps
```

---

## 2. Configure Environment Variables

### Backend (`backend/.env`)

Create `backend/.env` (you can start from `backend/.env.example`):

```env
PORT=4000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/event_booking_dev?schema=public"
JWT_SECRET="replace-with-a-secure-random-secret"
JWT_EXPIRES_IN="1d"
CORS_ORIGIN="http://localhost:5173"
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Port for the Express server (`4000` recommended for local dev) |
| `NODE_ENV` | No | `development` | Runtime environment (`development`, `test`, `production`) |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string (port `5433` for Docker Compose) |
| `JWT_SECRET` | Yes | — | Secret key used to sign and verify JWT tokens |
| `JWT_EXPIRES_IN` | No | `1d` | JWT expiration duration |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Allowed frontend origin(s), comma-separated |

### Frontend (`frontend/.env`)

Create `frontend/.env` (you can start from `frontend/.env.example`):

```env
VITE_API_URL=http://localhost:4000
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `http://localhost:5000` | Base URL of the backend API (must match backend `PORT`) |

---

## 3. Install Dependencies

Install dependencies in both `backend/` and `frontend/`:

```bash
cd backend
npm install
```

```bash
cd frontend
npm install
```

---

## 4. Run Prisma Migrations and Seed the Database

From `backend/`, generate the Prisma Client, apply migrations, and seed demo data:

```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

The seed script (`backend/prisma/seed.ts`) is idempotent (using `upsert`) and can be re-run safely at any time via `npm run prisma:seed` or `npx prisma db seed`. It creates:

- 2 demo user accounts (1 `ORGANIZER`, 1 `ATTENDEE`)
- 6 upcoming events across varied venues and prices (including 1 event with `2` `availableSeats` remaining for low-seat testing)
- 1 confirmed sample booking for the demo attendee

---

## 5. Start the Development Servers

Run the backend and frontend dev servers in separate terminals:

**Backend** (from `backend/`):

```bash
npm run dev
```

Starts the Express API with `tsx watch` at `http://localhost:4000` (or the configured `PORT`).

**Frontend** (from `frontend/`):

```bash
npm run dev
```

Starts the Vite dev server at `http://localhost:5173`.

---

## 6. Run the Backend Test Suite

The backend integration tests use Vitest and Supertest against a real PostgreSQL test database configured in `backend/.env.test`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/event_booking_test?schema=public"
JWT_SECRET="test-super-secret-key"
PORT=4001
```

If `event_booking_test` has not been created and migrated yet, create it in the running Postgres container and push/migrate the schema:

```bash
docker exec -it event-booking-postgres psql -U postgres -c "CREATE DATABASE event_booking_test;"
```

Then from `backend/`, apply the Prisma migrations to the test database and run the tests:

```bash
# PowerShell
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5433/event_booking_test?schema=public"; npx prisma migrate deploy
npm test
```

```bash
# macOS / Linux (bash/zsh)
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/event_booking_test?schema=public" npx prisma migrate deploy
npm test
```

---

## Demo Login Credentials

After running `npm run prisma:seed`, you can sign in with either account:

| Role | Email | Password |
| --- | --- | --- |
| `ORGANIZER` | `organizer@stagepass.dev` | `Organizer@123` |
| `ATTENDEE` | `attendee@stagepass.dev` | `Attendee@123` |
