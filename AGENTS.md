# Project Rules & Guidelines

## Tech Stack
- **Backend**: Node.js, TypeScript, Express, Prisma, PostgreSQL (real persisted DB only, never in-memory), Zod, JWT, Vitest + Supertest.
- Prisma: Strictly pinned to Prisma v6 (`6.19.3`). Keep `url = env("DATABASE_URL")` inside `backend/prisma/schema.prisma`. Do NOT upgrade to Prisma 7 or create `prisma.config.ts`.

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Vitest + React Testing Library.

- Architecture: Keep a clean, pragmatic layered flow (`server.ts` -> `app.ts` -> `middlewares` -> `routes` -> `controllers` -> `services` -> `prisma`). Do NOT create pass-through repository wrappers around Prisma; call the shared Prisma client directly inside `services/`.

## Strict TDD Workflow (Red → Green → Refactor)
NEVER write tests and implementation in the same turn.
- **RED**: Write ONLY failing tests and stop so the user can run them and commit.
- **GREEN**: Only after the user confirms the Red commit, write minimal code to pass the tests and stop.
- **REFACTOR**: Clean up into SOLID layers (`routes` → `controllers` → `services` → `repositories`) with meaningful comments while keeping all tests green.

## Commit Message Format
After every step, provide a commit message summarizing what was generated, followed by two blank lines and:

```
Co-authored-by: Google Antigravity <antigravity@users.noreply.github.com>
```
