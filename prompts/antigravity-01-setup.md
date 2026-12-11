Tool: Google Antigravity IDE
Session: 01 - Project Setup & Backend Scaffold

## User
You are pairing with me on the Event Ticket Booking System TDD kata.

TASK FOR THIS TURN (Setup only — do NOT write auth, event, or booking features yet):
1. Create `AGENTS.md` at the repo root (plain Markdown, no frontmatter) with these permanent rules:
   - Backend: Node.js, TypeScript, Express, Prisma, PostgreSQL (real persisted DB only, never in-memory), Zod, JWT, Vitest + Supertest.
   - Frontend: React, TypeScript, Vite, Tailwind CSS, Vitest + React Testing Library.
   - Strict TDD (Red → Green → Refactor): NEVER write tests and implementation in the same turn.
     - RED: Write ONLY failing tests and stop so I can run them and commit.
     - GREEN: Only after I confirm the Red commit, write minimal code to pass the tests and stop.
     - REFACTOR: Clean up into SOLID layers (routes → controllers → services → repositories) with meaningful comments while keeping all tests green.
   - After every step, give me a commit message summarizing what you generated, followed by two blank lines and:
     Co-authored-by: Google Antigravity <antigravity@users.noreply.github.com>

2. Scaffold `backend/` with TypeScript, Express, Prisma, Zod, Vitest + Supertest, `.env.example`, and folders under `src/`: `config`, `controllers`, `middlewares`, `repositories`, `routes`, `services`, `validators`, `app.ts`, `server.ts`.
3. Define Prisma models:
   - `User`: id (uuid), name, email (unique), passwordHash, role (USER | ADMIN, default USER), createdAt, updatedAt
   - `Event`: id (uuid), eventCode (unique), name, venue, category, dateTime, ticketPrice (Decimal 10,2), seatsAvailable (Int), createdAt, updatedAt
   - `Booking`: id (uuid), userId, eventId, tickets (Int), totalPrice (Decimal 10,2), status (CONFIRMED | CANCELLED, default CONFIRMED), bookedAt (DateTime default now)
4. Add one passing smoke test for `GET /api/health` and npm scripts (`dev`, `build`, `test`, `test:coverage`).



## Assistant
Ran list workspace root directory
Ran check backend directory and Node versions
Created AGENTS.md
Created package.json
Created tsconfig.json
Created vitest.config.ts
Created .env.example
Ran install backend npm dependencies · Exited with code 1
Ran install backend npm dependencies
Created schema.prisma
Created env.ts
Created .gitkeep
Created .gitkeep
Created .gitkeep
Created .gitkeep
Created .gitkeep
Created health.routes.ts
Created app.ts
Created server.ts
Created health.test.ts

Installing backend npm dependencies now; I will generate the Prisma client and run the smoke test and build once installation completes.

Ran validate Prisma schema and generate client · Exited with code 1

Validating the Prisma schema and generating the Prisma client now.

Ran validate Prisma schema and generate client

Re-running Prisma schema validation and client generation with `DATABASE_URL` set.

Ran run backend build and test coverage

Setup is complete (no auth, event, or booking features implemented yet).

### What Was Created
1. **Project Rules**
   - [AGENTS.md](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/AGENTS.md): Permanent tech stack, strict Red → Green → Refactor TDD workflow, and commit message rules.

2. **Backend Scaffold (`backend/`)**
   - [package.json](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/package.json): TypeScript, Express, Prisma, Zod, Vitest, Supertest, and scripts (`dev`, `build`, `test`, `test:coverage`).
   - [tsconfig.json](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/tsconfig.json), [vitest.config.ts](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/vitest.config.ts), [.env.example](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/.env.example).
   - Folder structure under `backend/src/`: `config/` ([env.ts](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/src/config/env.ts)), `controllers/`, `middlewares/`, `repositories/`, `routes/` ([health.routes.ts](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/src/routes/health.routes.ts)), `services/`, `validators/`, [app.ts](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/src/app.ts), [server.ts](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/src/server.ts).

3. **Prisma Schema**
   - [schema.prisma](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/prisma/schema.prisma): Defined `User`, `Event`, and `Booking` models with `Role` (`USER`, `ADMIN`) and `BookingStatus` (`CONFIRMED`, `CANCELLED`) enums.

4. **Health Check & Smoke Test**
   - `GET /api/health` in [health.routes.ts](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/src/routes/health.routes.ts) and smoke test in [health.test.ts](file:///s:/Shubham/Shubham%20Nolan/Project%20Dev/Assignment%20Placement/event-ticket-booking-system/backend/tests/health.test.ts).

### Verification
- `npx prisma validate` and `npx prisma generate` passed.
- `npm run build` (`tsc`) passed.
- `npm run test:coverage` passed (`1` test file, `1` test passed).

### Commit Message
```
chore: initialize AGENTS.md, backend scaffold, Prisma schema, and health smoke test


Co-authored-by: Google Antigravity <antigravity@users.noreply.github.com>
```