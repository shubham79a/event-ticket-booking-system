# StagePass — Event Ticket Booking System

Full-stack event ticketing and real-time seat capacity platform built with Node.js, TypeScript, Express, Prisma, PostgreSQL, React, Vite, and Tailwind CSS.

## Walkthrough Video

- **Video Demo (YouTube):** [Watch the StagePass End-to-End Walkthrough](https://www.youtube.com/watch?v=ea2evDvVHrI) (`https://www.youtube.com/watch?v=ea2evDvVHrI`)
- **Covers:** Incremental TDD commit progression (`RED` → `GREEN` → `REFACTOR`), archived AI session logs in `prompts/`, live execution of all **43/43** integration tests, full Attendee & Organizer flows, and transactional PostgreSQL `FOR UPDATE` row-level locking.

## Architecture Overview

- **Backend (`backend/src/`)**: Layered Express API (`server.ts` → `app.ts` → `middlewares/` → `routes/` → `controllers/` → `services/` → Prisma Client) backed by PostgreSQL with Zod request validation and JWT authentication (`ATTENDEE` and `ORGANIZER` roles).
- **Frontend (`frontend/src/`)**: React + TypeScript SPA with role-aware navigation, event search/venue/category filtering, live INR (`₹`) pricing via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`, booking management, and Organizer Studio CRUD.

### Data Model Overview (`backend/prisma/schema.prisma`)

- **`User`**: Stores `id` (UUID), `name`, `email` (unique), hashed `password`, and `role` (`ATTENDEE` | `ORGANIZER`).
- **`Event`**: Stores `id` (UUID), unique event `code`, `title`, `category`, `venue`, `dateTime`, `price`, `totalSeats`, `availableSeats`, and `organizerId` (foreign key to `User`).
- **`Booking`**: Stores `id` (UUID), `userId`, `eventId`, `tickets`, `totalPrice`, and `status` (`CONFIRMED` | `CANCELLED`), linking attendees to their reserved events.

### Concurrency & Atomic Seat Accounting

Booking creation and cancellation in `backend/src/services/booking.service.ts` run inside `prisma.$transaction(...)` with PostgreSQL row-level locking (`SELECT "id" FROM "Event" WHERE "id" = ...::uuid FOR UPDATE` / `SELECT "id" FROM "Booking" ... FOR UPDATE`):

- **No Overselling (`createBooking`)**: Locks the target `Event` row before checking future `dateTime` and `availableSeats >= tickets`, decrements `availableSeats`, and inserts a `CONFIRMED` booking with computed `totalPrice`. Concurrent requests for the last remaining seats serialize on the row lock so `availableSeats` never drops below `0`.
- **Safe Cancellation (`cancelBooking`)**: Locks the `Booking` row, verifies ownership (`403` otherwise) and current status (`409` if already `CANCELLED`), restores `availableSeats`, and marks the booking `CANCELLED` atomically without double-restoring seats.

---

## API Overview

| Resource | Endpoints | Access | Key Behavior |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Verifies API and PostgreSQL readiness |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login` | Public | Issues signed JWTs with `ATTENDEE` or `ORGANIZER` role |
| **Events** | `GET /api/events`, `GET /api/events/:id` | Public | Lists/fetches events with `search` and `venue` filtering |
| **Events (Manage)** | `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id` | `ORGANIZER` | Owner-scoped CRUD; blocks reducing `totalSeats` below booked seats |
| **Bookings** | `POST /api/bookings`, `GET /api/bookings/me`, booking cancellation endpoint | `ATTENDEE` / Auth | Atomic seat reservation and self-service cancellation with `FOR UPDATE` locking |

---

## Engineering & TDD Workflow

- **Test-Driven Development**: All backend modules (Health, Auth, Events, Bookings, and concurrent seat-locking edge cases) were built iteratively (`RED` → `GREEN` → `REFACTOR`) with **43 passing Vitest + Supertest integration tests** against an isolated PostgreSQL test database.
- **AI Session Logs**: Raw, unedited transcripts documenting architecture decisions, TDD loops, concurrency verification, frontend build, and database seeding are archived in [`prompts/`](prompts/).

---

## Local Development Setup

Follow the steps below to run the PostgreSQL database, backend API, frontend app, database seed, and backend test suite locally.

### Prerequisites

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

---

## Screenshots

### Home & Live Capacity Overview

| Hero & Live Capacity Engine | Featured Events Strip |
| :---: | :---: |
| <img width="420" alt="Hero and Live Capacity Engine" src="https://github.com/user-attachments/assets/ee9fa60d-6ff9-42e1-b75e-e0caceb96f0f" /> | <img width="420" alt="Featured Events Strip" src="https://github.com/user-attachments/assets/f4722d0c-b5d7-4222-a9d3-45a8f298dfe3" /> |

| Platform Capabilities | Attendee & Organizer Flows |
| :---: | :---: |
| <img width="420" alt="Platform Capabilities" src="https://github.com/user-attachments/assets/1af91e11-ead8-4a3b-8768-81f57f41ace3" /> | <img width="420" alt="Attendee and Organizer Flows" src="https://github.com/user-attachments/assets/f0482fef-41a3-4938-8c4f-f34b32d30268" /> |

### Events Catalog & Modular Filtering

| Search & Filter Toolbar | Upcoming Events Grid | Event States & Pricing |
| :---: | :---: | :---: |
| <img width="280" alt="Search and Filter Toolbar" src="https://github.com/user-attachments/assets/a759be25-337b-4398-957d-495f1365a861" /> | <img width="280" alt="Upcoming Events Grid" src="https://github.com/user-attachments/assets/eeecc53e-8088-40c9-8c76-ad0e65e38d61" /> | <img width="280" alt="Event States and Pricing" src="https://github.com/user-attachments/assets/3d894d48-3083-4516-81cf-6e8fb1664f83" /> |

### Event Detail & Live Ticket Calculator

<img width="650" alt="Event Detail and Live Ticket Calculator" src="https://github.com/user-attachments/assets/b370ee74-b22d-40ec-9a1f-67db3d2ce339" />

### My Bookings & Self-Service Cancellation

<img width="650" alt="My Bookings and Self-Service Cancellation" src="https://github.com/user-attachments/assets/c29b1165-607f-40da-ba4f-f1cb291e162e" />

### Organizer Studio

<img width="650" alt="Organizer Studio" src="https://github.com/user-attachments/assets/0a858ab3-6c08-4460-9ae2-ef32b5f7c2df" />

### Backend Integration Tests (43/43 Passing)

<img width="650" alt="Backend Integration Tests (43/43 Passing)" src="https://github.com/user-attachments/assets/666d8ccf-5da9-4c1e-af02-e292a4f6f445" />
