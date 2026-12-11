# TASKS.md — Event Ticket Booking System (TDD Kata)

**Stack:** React 18 + Vite + TypeScript + Tailwind CSS · Node.js + Express + TypeScript · PostgreSQL (managed with pgAdmin 4) · Prisma ORM · Jest + Supertest (backend) · Vitest + React Testing Library + MSW (frontend)

## How to use this file

- Work top to bottom. Tick `[ ]` → `[x]` as you go.
- Backend features follow strict **Red → Green → Refactor**: commit the failing test first, then the code that makes it pass, then the cleanup. Each gets its own commit.
- Every commit where AI helped gets the co-author trailer (see §0.6). If you wrote a commit entirely by hand, drop the trailer — honesty matters more than consistency.
- Save every AI chat as you go (§0.7). Don't leave this to the end.

## Table of Contents

- [Phase 0 — Prerequisites & Ground Rules](#phase-0--prerequisites--ground-rules)
- [Phase 1 — Repository & Monorepo Setup](#phase-1--repository--monorepo-setup)
- [Phase 2 — PostgreSQL + pgAdmin Setup](#phase-2--postgresql--pgadmin-setup)
- [Phase 3 — Backend Scaffold & Tooling](#phase-3--backend-scaffold--tooling)
- [Phase 4 — Database Schema (Prisma)](#phase-4--database-schema-prisma)
- [Phase 5 — Test Infrastructure](#phase-5--test-infrastructure)
- [Phase 6 — Auth: Register (TDD)](#phase-6--auth-register-tdd)
- [Phase 7 — Auth: Login + JWT (TDD)](#phase-7--auth-login--jwt-tdd)
- [Phase 8 — Auth Middleware & Admin Guard (TDD)](#phase-8--auth-middleware--admin-guard-tdd)
- [Phase 9 — Events: Create (TDD)](#phase-9--events-create-tdd)
- [Phase 10 — Events: List Upcoming (TDD)](#phase-10--events-list-upcoming-tdd)
- [Phase 11 — Events: Search (TDD)](#phase-11--events-search-tdd)
- [Phase 12 — Events: Update & Delete (TDD)](#phase-12--events-update--delete-tdd)
- [Phase 13 — Bookings: Book Tickets (TDD)](#phase-13--bookings-book-tickets-tdd)
- [Phase 14 — Events: Add Seats (TDD)](#phase-14--events-add-seats-tdd)
- [Phase 15 — Bookings: My Bookings (TDD)](#phase-15--bookings-my-bookings-tdd)
- [Phase 16 — Bookings: Cancel (TDD)](#phase-16--bookings-cancel-tdd)
- [Phase 17 — Backend Hardening & Refactor](#phase-17--backend-hardening--refactor)
- [Phase 18 — Frontend Scaffold](#phase-18--frontend-scaffold)
- [Phase 19 — Frontend: API Client & Auth State](#phase-19--frontend-api-client--auth-state)
- [Phase 20 — Frontend: Register & Login Pages](#phase-20--frontend-register--login-pages)
- [Phase 21 — Frontend: Events Dashboard](#phase-21--frontend-events-dashboard)
- [Phase 22 — Frontend: Search & Filter](#phase-22--frontend-search--filter)
- [Phase 23 — Frontend: Booking Flow](#phase-23--frontend-booking-flow)
- [Phase 24 — Frontend: My Bookings](#phase-24--frontend-my-bookings)
- [Phase 25 — Frontend: Admin UI](#phase-25--frontend-admin-ui)
- [Phase 26 — Design Polish, Responsiveness & Accessibility](#phase-26--design-polish-responsiveness--accessibility)
- [Phase 27 — Test Reports & Coverage](#phase-27--test-reports--coverage)
- [Phase 28 — README, Screenshots & AI Usage](#phase-28--readme-screenshots--ai-usage)
- [Phase 29 — Prompts Folder](#phase-29--prompts-folder)
- [Phase 30 — Deployment (Optional, Brownie Points)](#phase-30--deployment-optional-brownie-points)
- [Phase 31 — Final Review & Submission](#phase-31--final-review--submission)
- [Appendix A — API Contract](#appendix-a--api-contract)
- [Appendix B — Business Rules → Test Map](#appendix-b--business-rules--test-map)
- [Appendix C — Commit Message Conventions](#appendix-c--commit-message-conventions)

---

## Phase 0 — Prerequisites & Ground Rules

### 0.1 Install tools
- [x] Node.js 20 LTS or newer → `node -v`, `npm -v` (`v24.14.1`, `11.11.0`)
- [x] Git → `git --version` (`2.49.0.windows.1`)
- [ ] PostgreSQL 16 (installer includes pgAdmin 4 on Windows; on macOS use Postgres.app or Homebrew + install pgAdmin separately) *(PostgreSQL 18 service `postgresql-x64-18` is running locally)*
- [ ] pgAdmin 4 → open it and confirm it connects to `localhost:5432`
- [ ] VS Code (recommended extensions: ESLint, Prettier, Prisma, Tailwind CSS IntelliSense, Jest/Vitest runner)
- [ ] GitHub account (for the public repo) — or plan to submit a bundle

### 0.2 Configure Git identity
```bash
git config --global user.name "Hussain Tinwala"
git config --global user.email "your-email@example.com"
git config --global init.defaultBranch main
```

### 0.3 Rules from the assessment you must not break
- [ ] Fresh repo. First commit must be dated after you received the assessment. Don't copy from any earlier kata (Sweet Shop, Car Dealership).
- [ ] No plagiarism. No code copied from other repos.
- [ ] Real database. PostgreSQL, not in-memory.
- [ ] TDD visible in history. `test:` commit (red) → `feat:` commit (green) → `refactor:` commit.
- [ ] AI co-author trailer on every AI-assisted commit.
- [ ] `prompts/` folder with unedited chat exports of every AI session.
- [ ] `README` with: explanation, setup (backend + frontend), screenshots, "My AI Usage", test report.

### 0.4 Decisions locked in (document these in README "Design Decisions")

| Topic | Decision | Reason |
| --- | --- | --- |
| ORM | Prisma | Typed client, migrations, easy test DB reset |
| IDs | UUID | Not guessable in URLs |
| Money | `Decimal(10,2)` | Avoid float rounding errors |
| Auth | JWT (Bearer), bcrypt hashing, 1-day expiry | Matches spec |
| Roles | `USER` / `ADMIN` enum; register always creates `USER`; admin comes from seed | Prevent self-promotion |
| Validation | Zod schemas | One source of truth for request shape |
| Concurrency | Seat decrement inside a DB transaction with a conditional update | Prevent overselling |
| Event delete | Cascade delete its bookings | Spec is silent; simplest consistent behaviour — document it |
| "Upcoming" | `dateTime > now()` | Spec wording |
| Error shape | `{ "error": { "code": "STRING", "message": "Human text" } }` | "Clear error" requirement |

### 0.5 Branching
Simple and readable: work on `main`, or use short feature branches (`feat/auth`, `feat/bookings`) merged with `--no-ff` so the journey shows. Either is fine — just be consistent.

### 0.6 Co-author trailer (use on AI-assisted commits)
Format from the brief — subject, body, two empty lines, trailer:
```text
git commit -m "feat: implement user registration endpoint

Used Claude to draft the controller/service skeleton, then added validation and error handling manually.


Co-authored-by: Claude <noreply@anthropic.com>"
```
Use the name of whichever tool you actually used (Claude, ChatGPT, Copilot, Gemini…). One trailer per tool.

### 0.7 Save AI chats continuously
- [ ] After each AI session, export/save it immediately into `prompts/` (see Phase 29). Name: `prompts/01-claude-planning-tasks.md`, `prompts/02-claude-auth.md`, …
- [ ] This chat (the one that produced this file) is session #1 — export it.

---

## Phase 1 — Repository & Monorepo Setup

### Tasks
- [x] Create project folder and init git
  ```bash
  mkdir event-ticket-booking && cd event-ticket-booking
  git init
  ```
- [x] Create structure
  ```text
  event-ticket-booking/
  ├── backend/
  ├── frontend/
  ├── prompts/
  ├── docs/
  │   ├── screenshots/
  │   └── test-reports/
  ├── .gitignore
  ├── .editorconfig
  ├── README.md
  └── tasks.md
  ```
  ```bash
  mkdir backend frontend prompts docs docs/screenshots docs/test-reports
  ```
- [x] Root `.gitignore`
  ```gitignore
  node_modules/
  dist/
  build/
  coverage/
  .env
  .env.*
  !.env.example
  *.log
  .DS_Store
  .vscode/*
  !.vscode/extensions.json
  *.bundle
  ```
- [x] Root `.editorconfig` (2 spaces, LF, UTF-8, final newline)
- [x] Placeholder `README.md` with project title + one-line description
- [x] Add this `tasks.md`
- [x] Add `.gitkeep` in empty folders (`prompts/`, `docs/screenshots/`, `docs/test-reports/`) so they're tracked
- [x] Create GitHub repo (public) and connect remote
  ```bash
  git remote add origin https://github.com/<your-username>/event-ticket-booking.git
  ```

### ✅ Commit
```bash
git add .
git commit -m "chore: initialize repository structure and task plan

Set up monorepo layout (backend, frontend, prompts, docs), gitignore, editorconfig and tasks.md. Task plan drafted with Claude.


Co-authored-by: Claude <noreply@anthropic.com>"
git branch -M main
git push -u origin main
```

---

## Phase 2 — PostgreSQL + pgAdmin Setup

### Tasks
- [ ] Open pgAdmin 4 → Servers → connect to local server (user `postgres`)
- [ ] Create a dedicated login role
  - pgAdmin: Login/Group Roles → Create → name `ticket_app`, password set, privileges: Can login, Create databases (Prisma needs this for its shadow DB during `migrate dev`)
  - Or SQL (Query Tool):
    ```sql
    CREATE ROLE ticket_app WITH LOGIN PASSWORD 'change_me' CREATEDB;
    ```
- [ ] Create two databases, owner `ticket_app`:
  - `ticket_booking_dev` — local development
  - `ticket_booking_test` — automated tests only (wiped constantly)
  ```sql
  CREATE DATABASE ticket_booking_dev OWNER ticket_app;
  CREATE DATABASE ticket_booking_test OWNER ticket_app;
  ```
- [ ] Verify both appear under Databases in pgAdmin
- [x] Note connection strings (go in `.env`, never committed):
  ```text
  postgresql://ticket_app:change_me@localhost:5432/ticket_booking_dev?schema=public
  postgresql://ticket_app:change_me@localhost:5432/ticket_booking_test?schema=public
  ```
- [x] Write `docs/database-setup.md` with the steps above (pgAdmin clicks + SQL) — reviewers will follow it

### ✅ Commit
```bash
git add docs/database-setup.md
git commit -m "docs: add PostgreSQL and pgAdmin setup guide

Documents creating the ticket_app role and separate dev/test databases.


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 3 — Backend Scaffold & Tooling

### Tasks
- [x] Init package
  ```bash
  cd backend
  npm init -y
  ```
- [x] Install runtime deps
  ```bash
  npm i express cors helmet morgan dotenv zod bcryptjs jsonwebtoken @prisma/client
  ```
- [x] Install dev deps
  ```bash
  npm i -D typescript ts-node-dev @types/node @types/express @types/cors @types/morgan @types/bcryptjs @types/jsonwebtoken \
    prisma jest ts-jest @types/jest supertest @types/supertest \
    eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin prettier eslint-config-prettier \
    dotenv-cli jest-junit
  ```
- [x] `npx tsc --init` → set `"strict": true`, `"outDir": "dist"`, `"rootDir": "src"`, `"esModuleInterop": true`, `"target": "ES2022"`, `"module": "commonjs"`
- [x] ESLint + Prettier config files (`.eslintrc.cjs`, `.prettierrc`)
- [x] Folder structure
  ```text
  backend/
  ├── prisma/
  │   ├── schema.prisma
  │   └── seed.ts
  ├── src/
  │   ├── app.ts            # builds the Express app (no listen) → testable
  │   ├── server.ts         # imports app, calls listen
  │   ├── config/env.ts     # reads + validates env vars with zod
  │   ├── db/prisma.ts      # single PrismaClient instance
  │   ├── middleware/
  │   │   ├── authenticate.ts
  │   │   ├── requireAdmin.ts
  │   │   ├── validate.ts
  │   │   └── errorHandler.ts
  │   ├── utils/
  │   │   ├── AppError.ts
  │   │   └── jwt.ts
  │   └── modules/
  │       ├── auth/         (auth.routes.ts, auth.controller.ts, auth.service.ts, auth.schemas.ts)
  │       ├── events/       (events.routes.ts, events.controller.ts, events.service.ts, events.schemas.ts)
  │       └── bookings/     (bookings.routes.ts, bookings.controller.ts, bookings.service.ts, bookings.schemas.ts)
  └── tests/
      ├── setup/            (globalSetup.ts, testDb.ts, factories.ts)
      ├── unit/
      └── integration/
  ```
- [x] `.env.example` (committed) and `.env` / `.env.test` (not committed)
  ```dotenv
  # .env.example
  PORT=4000
  DATABASE_URL=postgresql://ticket_app:change_me@localhost:5432/ticket_booking_dev?schema=public
  JWT_SECRET=replace_with_long_random_string
  JWT_EXPIRES_IN=1d
  CORS_ORIGIN=http://localhost:5173
  ADMIN_EMAIL=admin@tickets.dev
  ADMIN_PASSWORD=Admin@123
  ```
  `.env.test` = same, but `DATABASE_URL` points to `ticket_booking_test`.
- [x] `package.json` scripts
  ```json
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "lint": "eslint . --ext .ts",
    "format": "prettier --write .",
    "db:migrate": "prisma migrate dev",
    "db:seed": "prisma db seed",
    "db:studio": "prisma studio",
    "test": "dotenv -e .env.test -- jest --runInBand",
    "test:watch": "dotenv -e .env.test -- jest --runInBand --watch",
    "test:coverage": "dotenv -e .env.test -- jest --runInBand --coverage"
  }
  ```
- [x] `jest.config.js` (`preset: 'ts-jest'`, `testEnvironment: 'node'`, `globalSetup`, `setupFilesAfterEach` if needed, coverage from `src/**/*.ts` excluding `server.ts`)
- [x] First TDD cycle — health check
  - 🔴 Write `tests/integration/health.test.ts`: `GET /api/health` → `200 { status: "ok" }`. Run → fails.
  - 🟢 Implement `app.ts` with the route. Run → passes.

### ✅ Commits
```bash
git add backend/package.json backend/package-lock.json backend/tsconfig.json backend/.eslintrc.cjs backend/.prettierrc backend/.env.example backend/jest.config.js
git commit -m "chore(backend): scaffold Express + TypeScript project with Jest

Adds tooling (TypeScript, ESLint, Prettier, Jest, Supertest, Prisma) and npm scripts.


Co-authored-by: Claude <noreply@anthropic.com>"

git add backend/tests/integration/health.test.ts
git commit -m "test(backend): add failing health check test (red)


Co-authored-by: Claude <noreply@anthropic.com>"

git add backend/src
git commit -m "feat(backend): add Express app with health endpoint (green)

Separates app construction (app.ts) from server startup (server.ts) so the app can be tested with Supertest.


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 4 — Database Schema (Prisma)

### Tasks
- [ ] `npx prisma init` (then edit generated files)
- [ ] Write `prisma/schema.prisma`
  ```prisma
  generator client {
    provider = "prisma-client-js"
  }

  datasource db {
    provider = "postgresql"
    url      = env("DATABASE_URL")
  }

  enum Role {
    USER
    ADMIN
  }

  enum EventCategory {
    CONCERT
    CONFERENCE
    SPORTS
    THEATRE
  }

  enum BookingStatus {
    CONFIRMED
    CANCELLED
  }

  model User {
    id           String    @id @default(uuid())
    name         String
    email        String    @unique
    passwordHash String
    role         Role      @default(USER)
    bookings     Booking[]
    createdAt    DateTime  @default(now())
    updatedAt    DateTime  @updatedAt
  }

  model Event {
    id             String        @id @default(uuid())
    code           String        @unique
    name           String
    venue          String
    category       EventCategory
    dateTime       DateTime
    price          Decimal       @db.Decimal(10, 2)
    seatsAvailable Int
    bookings       Booking[]
    createdAt      DateTime      @default(now())
    updatedAt      DateTime      @updatedAt

    @@index([dateTime])
    @@index([category])
  }

  model Booking {
    id          String        @id @default(uuid())
    userId      String
    eventId     String
    tickets     Int
    totalPrice  Decimal       @db.Decimal(10, 2)
    status      BookingStatus @default(CONFIRMED)
    bookedAt    DateTime      @default(now())
    cancelledAt DateTime?
    user        User          @relation(fields: [userId], references: [id], onDelete: Cascade)
    event       Event         @relation(fields: [eventId], references: [id], onDelete: Cascade)

    @@index([userId])
    @@index([eventId])
  }
  ```
- [ ] Add DB-level guard against negative seats (create migration with `--create-only`, then append SQL):
  ```sql
  ALTER TABLE "Event" ADD CONSTRAINT "seats_non_negative" CHECK ("seatsAvailable" >= 0);
  ALTER TABLE "Booking" ADD CONSTRAINT "tickets_positive" CHECK ("tickets" >= 1);
  ```
- [ ] Run migration on dev DB: `npx prisma migrate dev --name init`
- [ ] Open pgAdmin → `ticket_booking_dev` → Schemas → `public` → Tables → confirm `User`, `Event`, `Booking`, `_prisma_migrations` and the check constraints exist
- [ ] Write `prisma/seed.ts`:
  - Upsert admin user from `ADMIN_EMAIL`/`ADMIN_PASSWORD` (role `ADMIN`)
  - Upsert one normal demo user (`user@tickets.dev` / `User@123`)
  - Insert 8–12 sample events across all categories, mix of future dates, one sold out (`seatsAvailable: 0`), one in the past
- [ ] Register seed in `package.json`: `"prisma": { "seed": "ts-node prisma/seed.ts" }`
- [ ] `npm run db:seed` → check rows in pgAdmin (View/Edit Data → All Rows)
- [ ] `src/db/prisma.ts` exporting a single client

### ✅ Commits
```bash
git add backend/prisma/schema.prisma backend/prisma/migrations backend/src/db
git commit -m "feat(db): add Prisma schema for users, events and bookings

Includes role/category/status enums, unique event code, decimal money fields, indexes and check constraints preventing negative seats.


Co-authored-by: Claude <noreply@anthropic.com>"

git add backend/prisma/seed.ts backend/package.json
git commit -m "feat(db): add seed script for admin, demo user and sample events


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 5 — Test Infrastructure

### Tasks
- [ ] `tests/setup/globalSetup.ts` — runs once: `npx prisma migrate reset --force --skip-seed` against `.env.test` DB (guard: abort if `DATABASE_URL` doesn't contain `_test`)
- [ ] `tests/setup/testDb.ts` — `resetDb()` that truncates all tables:
  ```sql
  TRUNCATE "Booking", "Event", "User" RESTART IDENTITY CASCADE;
  ```
  Call in `beforeEach` of integration tests. Disconnect Prisma in `afterAll`.
- [ ] `tests/setup/factories.ts` — helpers:
  - `createUser({ role? })` → returns user + plain password
  - `createAdmin()`
  - `tokenFor(user)` → signed JWT
  - `createEvent(overrides?)` → future event with unique code by default
  - `futureDate(days)`, `pastDate(days)`
- [ ] Sanity test: `factories.test.ts` creates a user and event and reads them back
- [ ] Run `npm test` → green

### ✅ Commit
```bash
git add backend/tests/setup backend/jest.config.js
git commit -m "test(backend): add test database reset and data factories

Tests run against an isolated ticket_booking_test database that is migrated once and truncated before each test.


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 6 — Auth: Register (TDD)

Endpoint: `POST /api/auth/register` → body `{ name, email, password }`

### 🔴 Red — write these tests first (`tests/integration/auth.register.test.ts`)
- [ ] `201` + returns `{ user: { id, name, email, role: "USER" }, token }`
- [ ] Password is not returned and is stored hashed (assert DB value ≠ plain text, `bcrypt.compare` true)
- [ ] `409 EMAIL_TAKEN` when email already registered
- [ ] Email is case-insensitive / trimmed (`Test@X.com == test@x.com`)
- [ ] `400 VALIDATION_ERROR` for: missing name, invalid email, password < 8 chars
- [ ] Sending `role: "ADMIN"` in body still creates `USER`

```bash
git add backend/tests/integration/auth.register.test.ts
git commit -m "test(auth): add failing tests for user registration (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green — implement
- [ ] `AppError` class (`statusCode`, `code`, `message`)
- [ ] `errorHandler` middleware → formats `{ error: { code, message, details? } }`; zod errors → 400
- [ ] `validate(schema)` middleware
- [ ] `auth.schemas.ts` (zod), `auth.service.register()` (hash with bcrypt, cost 10), `auth.controller`, `auth.routes`
- [ ] Mount at `/api/auth`

```bash
git add backend/src
git commit -m "feat(auth): implement user registration endpoint (green)

Hashes passwords with bcrypt, normalises email, ignores client-sent role and returns a JWT on success.


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🔵 Refactor
- [ ] Extract JWT signing into `utils/jwt.ts`; tidy naming; add JSDoc comments
- [ ] Tests still green

```bash
git add backend/src
git commit -m "refactor(auth): extract token helper and document auth service


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 7 — Auth: Login + JWT (TDD)

Endpoint: `POST /api/auth/login` → body `{ email, password }`

### 🔴 Red (`tests/integration/auth.login.test.ts`)
- [ ] `200` + `{ user, token }` with correct credentials
- [ ] Token decodes to `{ sub: userId, role }` and has an expiry
- [ ] `401 INVALID_CREDENTIALS` for wrong password
- [ ] `401 INVALID_CREDENTIALS` for unknown email (same message — don't leak which one)
- [ ] `400` for missing fields
- [ ] Unit test `utils/jwt.ts`: sign/verify round-trip; tampered token fails

```bash
git add backend/tests
git commit -m "test(auth): add failing tests for login and JWT issuance (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
- [ ] `auth.service.login()`, route, controller

```bash
git add backend/src
git commit -m "feat(auth): implement login with JWT (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🔵 Refactor (if needed)
```bash
git add backend/src
git commit -m "refactor(auth): simplify credential check flow


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 8 — Auth Middleware & Admin Guard (TDD)

### 🔴 Red (`tests/unit/middleware.test.ts` or integration using a temporary protected test route)
- [ ] `authenticate`: no header → `401 UNAUTHENTICATED`
- [ ] Malformed header (`Token abc`) → `401`
- [ ] Expired/invalid token → `401`
- [ ] Token for a deleted user → `401`
- [ ] Valid token → `req.user = { id, role }`, calls `next()`
- [ ] `requireAdmin`: `USER` → `403 FORBIDDEN`; `ADMIN` → passes

```bash
git add backend/tests
git commit -m "test(auth): add failing tests for authenticate and requireAdmin middleware (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
- [ ] Implement both middlewares; extend Express `Request` type (`src/types/express.d.ts`)

```bash
git add backend/src
git commit -m "feat(auth): add JWT authentication and admin authorization middleware (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 9 — Events: Create (TDD)

Endpoint: `POST /api/events` (Admin) → `{ code, name, venue, category, dateTime, price, seatsAvailable }`

### 🔴 Red (`tests/integration/events.create.test.ts`)
- [ ] `201` + created event (price serialised as number/string consistently, e.g. `"1499.00"` or `1499` — pick one and document)
- [ ] `401` without token
- [ ] `403` for normal user
- [ ] `409 EVENT_CODE_EXISTS` when code already used (business rule: unique event code)
- [ ] Code uniqueness is case-insensitive? → decide (recommended: store codes uppercased, so `rock-01` and `ROCK-01` clash). Test it.
- [ ] `400` for: missing fields, invalid category, invalid date, `price < 0`, `seatsAvailable` negative or non-integer
- [ ] Creating an event in the past → `400` (sensible; document it)

```bash
git add backend/tests
git commit -m "test(events): add failing tests for admin event creation (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
- [ ] Zod schema, service (catch Prisma `P2002` → 409 or pre-check), controller, route with `authenticate`, `requireAdmin`

```bash
git add backend/src
git commit -m "feat(events): implement admin event creation with unique code check (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🔵 Refactor
- [ ] Introduce an `eventMapper` / serializer (Decimal → output format) reused everywhere

```bash
git add backend/src
git commit -m "refactor(events): add event serializer for consistent API output


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 10 — Events: List Upcoming (TDD)

Endpoint: `GET /api/events` (Authenticated)

### 🔴 Red
- [ ] `401` without token
- [ ] Returns only events with `dateTime > now`, sorted ascending by date
- [ ] Past events excluded
- [ ] Sold-out future events are included (UI disables button)
- [ ] Empty array when none
- [ ] (Optional) pagination `?page=&limit=` → returns `{ data, meta: { page, limit, total } }` — decide shape now

```bash
git add backend/tests
git commit -m "test(events): add failing tests for listing upcoming events (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
```bash
git add backend/src
git commit -m "feat(events): list upcoming events sorted by date (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 11 — Events: Search (TDD)

Endpoint: `GET /api/events/search?name=&venue=&category=&dateFrom=&dateTo=&minPrice=&maxPrice=`

> ⚠️ Register `/search` before `/:id` routes, or Express will treat `"search"` as an id.

### 🔴 Red (`tests/integration/events.search.test.ts`) — seed a known set of events first
- [ ] `name` partial, case-insensitive (`rock` matches `"Rock Night"`)
- [ ] `venue` partial, case-insensitive
- [ ] `category` exact (`concert`/`CONCERT` both accepted)
- [ ] `dateFrom` only, `dateTo` only, both (inclusive range)
- [ ] `minPrice` only, `maxPrice` only, both (inclusive)
- [ ] Multiple filters combine with AND
- [ ] No filters → behaves like upcoming list
- [ ] Results exclude past events (decide + document; recommended: yes)
- [ ] `400` for invalid category, invalid date, `minPrice > maxPrice`, `dateFrom > dateTo`
- [ ] `401` without token

```bash
git add backend/tests
git commit -m "test(events): add failing tests for event search filters (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
- [ ] Build Prisma `where` dynamically (`contains` + `mode: 'insensitive'`, `gte`/`lte`)

```bash
git add backend/src
git commit -m "feat(events): implement search by name, venue, category, date and price (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🔵 Refactor
- [ ] Extract `buildEventFilter(query)` pure function + unit tests for it

```bash
git add backend/src backend/tests
git commit -m "refactor(events): extract search filter builder into pure function


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 12 — Events: Update & Delete (TDD)

Endpoints: `PUT /api/events/:id`, `DELETE /api/events/:id` (Admin)

### 🔴 Red
**Update**
- [ ] `200` + updated event (partial update allowed — document whether `PUT` accepts partial body)
- [ ] `409 EVENT_CODE_EXISTS` when changing code to another event's code (business rule)
- [ ] Updating with its own current code → allowed
- [ ] `404 EVENT_NOT_FOUND` for unknown id; `400` for malformed UUID
- [ ] `400` for invalid fields
- [ ] `403` for `USER`, `401` without token
- [ ] Changing price does not change `totalPrice` of existing bookings

**Delete**
- [ ] `204` on success; event gone from DB
- [ ] Its bookings removed (cascade) — matches documented decision
- [ ] `404` for unknown id; `403` for `USER`; `401` without token

```bash
git add backend/tests
git commit -m "test(events): add failing tests for admin update and delete (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
```bash
git add backend/src
git commit -m "feat(events): implement admin update and delete with code uniqueness (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🔵 Refactor
```bash
git add backend/src
git commit -m "refactor(events): share id validation and not-found handling


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 13 — Bookings: Book Tickets (TDD)

Endpoint: `POST /api/events/:id/book` → `{ "tickets": 2 }` (Authenticated)

### 🔴 Red (`tests/integration/bookings.book.test.ts`)
- [ ] `201` + booking `{ id, eventId, tickets, totalPrice, status: "CONFIRMED", bookedAt }`
- [ ] `seatsAvailable` decreases by `tickets`
- [ ] `totalPrice = event.price × tickets` (test with a decimal price, e.g. `499.50 × 3 = 1498.50`)
- [ ] Booking row stores user, event, tickets, `totalPrice`, `bookedAt`, `status` (booking record rule)
- [ ] Ticket count rule — each returns `400 INVALID_TICKET_COUNT` and seats unchanged:
  - [ ] `tickets: 0`
  - [ ] `tickets: -1`
  - [ ] `tickets: 1.5`
  - [ ] `tickets: "2"` (string) — decide: reject (recommended)
  - [ ] missing `tickets`
- [ ] `tickets > seatsAvailable` → `400 NOT_ENOUGH_SEATS`, seats unchanged
- [ ] Sold-out event (0 seats) → `400 NOT_ENOUGH_SEATS`
- [ ] Booking exactly the remaining seats → succeeds, seats becomes 0
- [ ] No past events: event whose `dateTime <= now` → `400 EVENT_ALREADY_STARTED`, seats unchanged
- [ ] `404` for unknown event
- [ ] `401` without token
- [ ] Concurrency: event with 5 seats, fire 3 parallel requests of 2 tickets → exactly 2 succeed, seats = 1, never negative

```bash
git add backend/tests
git commit -m "test(bookings): add failing tests for booking tickets and business rules (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
- [ ] In `bookings.service.book()` use `prisma.$transaction`:
  - Load event → 404 if missing
  - Check date → 400 if started
  - Atomic conditional decrement:
    ```ts
    const updated = await tx.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets }, dateTime: { gt: new Date() } },
      data: { seatsAvailable: { decrement: tickets } },
    });
    if (updated.count === 0) throw new AppError(400, 'NOT_ENOUGH_SEATS', '...');
    ```
  - Create booking with `totalPrice = price.mul(tickets)` (Prisma Decimal)
- [ ] Route lives in events router but delegates to bookings service

```bash
git add backend/src
git commit -m "feat(bookings): implement ticket booking with atomic seat decrement (green)

Uses a transaction with a conditional update so concurrent requests cannot oversell; price is captured at booking time.


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🔵 Refactor
```bash
git add backend/src
git commit -m "refactor(bookings): isolate pricing and validation helpers


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 14 — Events: Add Seats (TDD)

Endpoint: `POST /api/events/:id/add-seats` → `{ "seats": 50 }` (Admin)

### 🔴 Red
- [ ] `200` + event with `seatsAvailable` increased by 50
- [ ] Works on a sold-out event (0 → 50)
- [ ] `400` for `seats <= 0`, non-integer, missing, string
- [ ] `404` unknown event; `403` `USER`; `401` no token
- [ ] (Decide) adding seats to a past event → `400` (recommended; document)

```bash
git add backend/tests
git commit -m "test(events): add failing tests for admin add-seats (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
```bash
git add backend/src
git commit -m "feat(events): implement admin add-seats endpoint (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 15 — Bookings: My Bookings (TDD)

Endpoint: `GET /api/bookings/me` (Authenticated)

### 🔴 Red
- [ ] Returns only the logged-in user's bookings (create bookings for 2 users, assert isolation)
- [ ] Each booking includes event summary (`name`, `venue`, `dateTime`, `code`, `category`) for the UI
- [ ] Includes both `CONFIRMED` and `CANCELLED`
- [ ] Sorted newest first
- [ ] Includes a computed `canCancel` boolean (confirmed AND event not started) — makes the UI simple
- [ ] Empty array for user with no bookings
- [ ] `401` without token

```bash
git add backend/tests
git commit -m "test(bookings): add failing tests for listing my bookings (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
```bash
git add backend/src
git commit -m "feat(bookings): implement GET /api/bookings/me with event details (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 16 — Bookings: Cancel (TDD)

Endpoint: `POST /api/bookings/:id/cancel` (Authenticated, owner only)

### 🔴 Red (`tests/integration/bookings.cancel.test.ts`)
- [ ] `200` + booking with `status: "CANCELLED"` and `cancelledAt` set
- [ ] Event `seatsAvailable` increases by booking's `tickets`
- [ ] Another user tries to cancel → `403 NOT_BOOKING_OWNER`, nothing changes
- [ ] Admin who isn't the owner → also `403` (spec: only the user who made it)
- [ ] Cancel twice → `409 BOOKING_ALREADY_CANCELLED`, seats not returned twice
- [ ] Event already started → `400 EVENT_ALREADY_STARTED`, nothing changes
- [ ] `404` unknown booking; `401` no token
- [ ] Concurrency: two parallel cancels of same booking → seats returned exactly once

```bash
git add backend/tests
git commit -m "test(bookings): add failing tests for booking cancellation rules (red)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🟢 Green
- [ ] Transaction: conditional update `where: { id, userId, status: 'CONFIRMED' }` → if count 0, figure out which error; then increment event seats

```bash
git add backend/src
git commit -m "feat(bookings): implement owner-only cancellation returning seats (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

### 🔵 Refactor
```bash
git add backend/src
git commit -m "refactor(bookings): clarify cancellation error resolution


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 17 — Backend Hardening & Refactor

### Tasks
- [ ] Unknown routes → `404 NOT_FOUND` JSON (test it)
- [ ] Malformed JSON body → `400` (test it)
- [ ] `helmet`, `cors` (origin from env), `express.json({ limit: '100kb' })`
- [ ] `morgan` logging off in test env
- [ ] `config/env.ts` validates env with zod; app fails fast if `JWT_SECRET` missing
- [ ] Optional: rate limit on `/api/auth/*` (`express-rate-limit`)
- [ ] Review SOLID: controllers thin (HTTP only), services hold business logic, Prisma only in services
- [ ] JSDoc on every service function explaining the business rule it enforces
- [ ] `npm run lint` clean
- [ ] `npm run test:coverage` → aim ≥ 90% lines on `src/modules`
- [ ] (Optional) OpenAPI/Swagger doc at `/api/docs` or `docs/api.md`

### ✅ Commits
```bash
git add backend
git commit -m "test(api): add tests for 404 routes and malformed JSON (red)


Co-authored-by: Claude <noreply@anthropic.com>"

git add backend
git commit -m "feat(api): add not-found handler, security headers and env validation (green)


Co-authored-by: Claude <noreply@anthropic.com>"

git add backend
git commit -m "refactor(backend): tidy layering, add JSDoc and fix lint warnings


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 18 — Frontend Scaffold

### Tasks
- [ ] Create app
  ```bash
  cd ../frontend
  npm create vite@latest . -- --template react-ts
  npm i
  ```
- [ ] Tailwind (follow current Tailwind docs for Vite — v4 uses `@tailwindcss/vite` plugin + `@import "tailwindcss";` in `index.css`)
  ```bash
  npm i -D tailwindcss @tailwindcss/vite
  ```
- [ ] Libraries
  ```bash
  npm i react-router-dom axios react-hook-form zod @hookform/resolvers react-hot-toast date-fns lucide-react
  npm i -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event msw @vitest/coverage-v8
  ```
- [ ] `vite.config.ts`: `test: { environment: 'jsdom', setupFiles: './src/test/setup.ts', coverage: { provider: 'v8' } }`, dev proxy `/api` → `http://localhost:4000`
- [ ] `.env.example`: `VITE_API_URL=http://localhost:4000/api`
- [ ] Folder structure
  ```text
  frontend/src/
  ├── api/        (client.ts, auth.ts, events.ts, bookings.ts)
  ├── components/ (Navbar, EventCard, BookingModal, SearchFilters, ProtectedRoute, AdminRoute, Spinner, EmptyState, ConfirmDialog)
  ├── context/    (AuthContext.tsx)
  ├── hooks/      (useEvents.ts, useBookings.ts)
  ├── pages/      (LoginPage, RegisterPage, EventsPage, MyBookingsPage, admin/AdminEventsPage, admin/EventFormPage, NotFoundPage)
  ├── types/      (api.ts)
  ├── utils/      (format.ts, eventStatus.ts)
  ├── test/       (setup.ts, server.ts, handlers.ts)
  ├── App.tsx
  └── main.tsx
  ```
- [ ] Scripts: `"test": "vitest run"`, `"test:watch": "vitest"`, `"test:coverage": "vitest run --coverage"`, `"lint"`
- [ ] Smoke test: `App` renders without crashing

### ✅ Commit
```bash
git add frontend
git commit -m "chore(frontend): scaffold React + Vite + TypeScript + Tailwind app

Adds router, form, HTTP and testing libraries (Vitest, RTL, MSW).


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 19 — Frontend: API Client & Auth State

### Tasks
- [ ] `types/api.ts` mirroring backend shapes (`User`, `Event`, `Booking`, `ApiError`)
- [ ] `api/client.ts`: axios instance with `baseURL`, request interceptor adding `Authorization: Bearer <token>`, response interceptor → on 401 clear auth and redirect to `/login`
- [ ] Helper `getErrorMessage(err)` reading `error.message` from backend shape
- [ ] `AuthContext`: `user`, `token`, `login()`, `register()`, `logout()`, `isAdmin`; persist token in `localStorage`
- [ ] `ProtectedRoute` (redirect to `/login`) and `AdminRoute` (redirect to `/` + toast)
- [ ] MSW handlers for all endpoints in `test/handlers.ts`
- [ ] Tests: `utils/eventStatus.test.ts` (`isSoldOut`, `hasStarted`, `canBook`), `AuthContext` login/logout, `ProtectedRoute` redirect

### ✅ Commits
```bash
git add frontend/src
git commit -m "test(frontend): add tests for auth context, route guards and event status helpers (red)


Co-authored-by: Claude <noreply@anthropic.com>"

git add frontend/src
git commit -m "feat(frontend): add API client, auth context and protected routes (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 20 — Frontend: Register & Login Pages

### Tasks
- [ ] Register form: name, email, password, confirm password — client-side validation (zod), inline errors, submit spinner, server error toast (e.g. `"Email already registered"`)
- [ ] Login form: email, password; show/hide password toggle
- [ ] On success → save token, redirect to `/events`
- [ ] Links between login ↔ register
- [ ] Demo credentials hint on login page (dev only) — handy for reviewers
- [ ] Tests: validation messages appear; successful submit redirects; 401 shows error

### ✅ Commits
```bash
git add frontend/src
git commit -m "test(frontend): add failing tests for login and register forms (red)


Co-authored-by: Claude <noreply@anthropic.com>"

git add frontend/src
git commit -m "feat(frontend): implement login and registration pages (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 21 — Frontend: Events Dashboard

### Tasks
- [ ] `Navbar`: logo, Events, My Bookings, Admin (only if admin), user name, Logout; mobile hamburger
- [ ] `EventsPage` fetches `GET /api/events`
- [ ] `EventCard`: name, category badge (colour per category), venue, formatted date/time, price (₹ formatting via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`), seats left, `"Sold out"` / `"Started"` badge, Book button
- [ ] Book button disabled if `seatsAvailable === 0` or event started, with tooltip/label explaining why
- [ ] Loading skeletons, empty state, error state with retry
- [ ] Responsive grid (1 / 2 / 3 columns)
- [ ] Tests: renders list from MSW; sold-out card has disabled button; started event disabled; empty state

### ✅ Commits
```bash
git add frontend/src
git commit -m "test(frontend): add failing tests for events dashboard and event card (red)


Co-authored-by: Claude <noreply@anthropic.com>"

git add frontend/src
git commit -m "feat(frontend): implement events dashboard with event cards (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 22 — Frontend: Search & Filter

### Tasks
- [ ] `SearchFilters` component: name, venue text inputs; category select; date from/to; min/max price
- [ ] Debounce text inputs (~300ms); call `GET /api/events/search`
- [ ] Sync filters to URL query params (shareable, survives refresh)
- [ ] `"Clear filters"` button; active-filter count badge
- [ ] Client-side validation: `min <= max`, `from <= to`
- [ ] Collapsible filter panel on mobile
- [ ] Tests: typing name triggers search with correct params; category filter; clear resets

### ✅ Commits
```bash
git add frontend/src
git commit -m "test(frontend): add failing tests for search and filter panel (red)


Co-authored-by: Claude <noreply@anthropic.com>"

git add frontend/src
git commit -m "feat(frontend): implement event search and filters synced to URL (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 23 — Frontend: Booking Flow

### Tasks
- [ ] Clicking Book opens `BookingModal`
- [ ] Ticket quantity stepper (− / input / +), min 1, max `seatsAvailable` (optionally cap at 10 per booking — document if you do)
- [ ] Live total: `price × tickets`
- [ ] Confirm → `POST /api/events/:id/book` → success toast, close modal, refresh event (seats updated)
- [ ] Server errors shown in modal (e.g. `"Only 3 seats left"` when someone else booked first)
- [ ] Accessible modal: focus trap, Esc closes, `aria-modal`, labelled title
- [ ] Tests: stepper bounds; total updates; success updates seats; error message displayed

### ✅ Commits
```bash
git add frontend/src
git commit -m "test(frontend): add failing tests for booking modal (red)


Co-authored-by: Claude <noreply@anthropic.com>"

git add frontend/src
git commit -m "feat(frontend): implement booking modal with quantity picker and live total (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 24 — Frontend: My Bookings

### Tasks
- [ ] `MyBookingsPage` → `GET /api/bookings/me`
- [ ] Show: event name, venue, date, tickets, total price, booked at, status badge (green Confirmed / grey Cancelled)
- [ ] Tabs or filter: Upcoming / Past / Cancelled
- [ ] Cancel button only when `canCancel` is true
- [ ] Confirm dialog before cancelling → `POST /api/bookings/:id/cancel` → toast, update status in place
- [ ] Empty state with link to browse events
- [ ] Tests: cancel button only on cancellable bookings; confirm dialog; status updates after cancel

### ✅ Commits
```bash
git add frontend/src
git commit -m "test(frontend): add failing tests for My Bookings page and cancellation (red)


Co-authored-by: Claude <noreply@anthropic.com>"

git add frontend/src
git commit -m "feat(frontend): implement My Bookings page with cancel flow (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 25 — Frontend: Admin UI

### Tasks
- [ ] `/admin/events` (`AdminRoute`): table of all events (code, name, date, category, price, seats) with Edit / Delete / Add Seats actions; cards on mobile
- [ ] `"New Event"` → `EventFormPage` (create) — all fields, category select, `datetime-local` input, validation, server error for duplicate code shown on the code field
- [ ] Edit → same form prefilled → `PUT`
- [ ] Delete → confirm dialog (warn that bookings are removed) → `DELETE`
- [ ] Add Seats → small modal with number input → `POST /add-seats`
- [ ] Non-admin visiting `/admin` → redirected with toast
- [ ] Tests: admin link hidden for users; form validation; duplicate code error shown; delete confirm; add seats updates value

### ✅ Commits
```bash
git add frontend/src
git commit -m "test(frontend): add failing tests for admin event management (red)


Co-authored-by: Claude <noreply@anthropic.com>"

git add frontend/src
git commit -m "feat(frontend): implement admin create, edit, delete and add-seats UI (green)


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 26 — Design Polish, Responsiveness & Accessibility

### Tasks
- [ ] Pick a visual identity: colour palette (Tailwind theme tokens), one display font (Google Fonts), consistent radius/shadows
- [ ] Hero/header on events page with tagline
- [ ] Category-specific accent colours/icons (lucide icons: `Music`, `Presentation`, `Trophy`, `Theater`)
- [ ] Hover/focus states, transitions, skeleton loaders
- [ ] Dark mode (optional, nice touch)
- [ ] Test at 375px, 768px, 1280px widths — no horizontal scroll
- [ ] Accessibility: labels on all inputs, visible focus rings, colour contrast AA, buttons have accessible names, disabled buttons explain why
- [ ] 404 page
- [ ] Favicon + page titles

### ✅ Commit
```bash
git add frontend
git commit -m "style(frontend): polish visual design, responsiveness and accessibility


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 27 — Test Reports & Coverage

### Tasks
- [ ] Backend: `npm run test:coverage` (from `backend/`)
- [ ] Frontend: `npm run test:coverage` (from `frontend/`)
- [ ] Save reports into repo:
  ```bash
  # backend
  cd backend
  npm run test:coverage -- --json --outputFile=../docs/test-reports/backend-results.json
  npx jest --coverage --coverageReporters=text-summary > ../docs/test-reports/backend-coverage.txt

  # frontend
  cd ../frontend
  npx vitest run --coverage --reporter=verbose > ../docs/test-reports/frontend-results.txt
  ```
- [ ] Screenshot both terminal outputs → `docs/screenshots/backend-tests.png`, `frontend-tests.png`
- [ ] Write `docs/test-reports/TEST_REPORT.md`: totals (suites/tests passed), coverage table, what is covered, known gaps
- [ ] Coverage targets: backend ≥ 90%, frontend ≥ 70% (adjust honestly to what you achieve)

### ✅ Commit
```bash
git add docs/test-reports docs/screenshots
git commit -m "docs: add backend and frontend test reports with coverage


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 28 — README, Screenshots & AI Usage

### Screenshots to capture (`docs/screenshots/`)
- [ ] `01-login.png`, `02-register.png`
- [ ] `03-events-dashboard.png` (show a sold-out + started card)
- [ ] `04-search-filters.png`
- [ ] `05-booking-modal.png`
- [ ] `06-my-bookings.png` (one confirmed, one cancelled)
- [ ] `07-admin-events.png`, `08-admin-event-form.png`, `09-add-seats.png`
- [ ] `10-mobile-view.png`
- [ ] `11-pgadmin-tables.png` (shows PostgreSQL tables in pgAdmin)

### `README.md` sections
- [ ] Title + short description + tech badges
- [ ] Live demo link (if deployed) + demo credentials (admin + user)
- [ ] Features list
- [ ] Tech stack
- [ ] Architecture: folder structure, layering (routes → controllers → services → Prisma), short diagram
- [ ] Prerequisites: Node 20+, PostgreSQL 16, pgAdmin 4
- [ ] Local setup — Database: link to `docs/database-setup.md`
- [ ] Local setup — Backend
  ```bash
  cd backend
  cp .env.example .env       # edit DATABASE_URL, JWT_SECRET
  cp .env.example .env.test  # point DATABASE_URL to ticket_booking_test
  npm install
  npx prisma migrate dev
  npm run db:seed
  npm run dev                # http://localhost:4000
  ```
- [ ] Local setup — Frontend
  ```bash
  cd frontend
  cp .env.example .env
  npm install
  npm run dev                # http://localhost:5173
  ```
- [ ] Running tests (both) + link to `docs/test-reports/TEST_REPORT.md`
- [ ] API reference (table from Appendix A)
- [ ] Business rules & how they're enforced
- [ ] Design decisions (table from §0.4)
- [ ] Screenshots (embedded images)
- [ ] TDD approach: explain red-green-refactor, point to commit history (`git log --oneline` excerpt)
- [ ] My AI Usage (mandatory — write honestly, in your own words):
  - Tools used (e.g. Claude, Copilot…)
  - How each was used, concretely ("I used Claude to draft this task plan and the Prisma schema", "Claude suggested the conditional update for concurrency; I wrote the concurrency test myself to verify it", etc.)
  - What you rejected or changed from AI output and why
  - Reflection: where it sped you up, where it was wrong, what you learned
  - Pointer to `prompts/` folder
- [ ] Future improvements (payments, seat maps, email confirmations, pagination, etc.)

### ✅ Commit
```bash
git add README.md docs/screenshots
git commit -m "docs: write README with setup guide, screenshots and AI usage section


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 29 — Prompts Folder

### Tasks
- [ ] Put every AI session used for this assessment in `prompts/`, exactly as exported — no summarising, editing or converting
- [ ] Allowed redactions only: credentials, personal info, local file paths
- [ ] Naming: `NN-tool-topic.ext` → `01-claude-tasks-plan.md`, `02-claude-backend-auth.json`, `03-copilot-chat-frontend.txt`
- [ ] If a tool can't export: paste the complete conversation into a file and name the tool in the filename
- [ ] Share links are allowed instead → `prompts/share-links.md` listing them (check they're public)
- [ ] `prompts/README.md` — one line per file: tool + what the session covered (this index is your own text; the exports stay untouched)

### ✅ Commit
```bash
git add prompts
git commit -m "docs: add complete AI chat history exports to prompts folder


Co-authored-by: Claude <noreply@anthropic.com>"
```

---

## Phase 30 — Deployment (Optional, Brownie Points)

### Suggested setup

| Part | Platform |
| --- | --- |
| PostgreSQL | Neon, Supabase, or Render PostgreSQL |
| Backend | Render (Web Service) or Railway |
| Frontend | Vercel or Netlify |

### Tasks
- [ ] Create hosted Postgres → copy connection string
- [ ] Backend service: root `backend/`, build `npm install && npx prisma generate && npm run build`, start `npx prisma migrate deploy && npm start`
- [ ] Backend env vars: `DATABASE_URL`, `JWT_SECRET` (new strong value), `JWT_EXPIRES_IN`, `CORS_ORIGIN` (frontend URL), `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- [ ] Run seed once against production DB
- [ ] Frontend: root `frontend/`, build `npm run build`, output `dist`, env `VITE_API_URL=https://<backend>/api`
- [ ] SPA rewrite rule (Vercel `vercel.json`: rewrite all to `/index.html`; Netlify `_redirects`: `/* /index.html 200`)
- [ ] Smoke test live: register, login, search, book, cancel, admin flows
- [ ] (Optional) connect pgAdmin to the hosted DB to verify
- [ ] Add live URL + demo credentials to `README`

### ✅ Commit
```bash
git add .
git commit -m "chore(deploy): add deployment config for Render and Vercel

Adds SPA rewrites, production build/start scripts and README links.


Co-authored-by: Claude <noreply@anthropic.com>"
git push
```

---

## Phase 31 — Final Review & Submission

### Pre-submission checklist
- [ ] Fresh clone in a new folder → follow README exactly → backend + frontend run
- [ ] `npm test` passes in both `backend/` and `frontend/`
- [ ] `npm run lint` clean in both
- [ ] No `.env`, secrets, `node_modules`, `coverage/` committed → `git ls-files | grep -E "\.env$|node_modules"` returns nothing
- [ ] `git log --oneline` reads like a story; red → green → refactor visible for backend
- [ ] Every AI-assisted commit has the `Co-authored-by` trailer → `git log --format="%h %s%n%b" | grep -c "Co-authored-by"`
- [ ] `README` has: explanation, setup, screenshots, My AI Usage, test report
- [ ] `prompts/` contains every session, unedited
- [ ] All 12 endpoints work (Appendix A) and all business rules tested (Appendix B)
- [ ] Repo is public (or prepare bundle)
- [ ] Re-read the PDF once more, line by line

### ✅ Final commit
```bash
git add .
git commit -m "chore: final review and cleanup before submission


Co-authored-by: Claude <noreply@anthropic.com>"
git push
```

### Submit — Option 1: GitHub link
Share `https://github.com/<your-username>/event-ticket-booking`

### Submit — Option 2: Git bundle
```bash
git status                              # must be clean
git bundle create hussain-tinwala.bundle --all
git bundle verify hussain-tinwala.bundle # should report the bundle is okay
```
Upload the `.bundle` file at the link in the assessment.

### Interview prep
- [ ] Be able to explain: why Prisma, how JWT flows, how overselling is prevented, why price is captured at booking time, how tests isolate the DB
- [ ] Be ready to walk through 2–3 specific AI interactions: what you asked, what you kept, what you fixed

---

## Appendix A — API Contract

| Method | Endpoint | Auth | Body | Success | Main errors |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | — | `{ name, email, password }` | `201` `{ user, token }` | `400`, `409 EMAIL_TAKEN` |
| `POST` | `/api/auth/login` | — | `{ email, password }` | `200` `{ user, token }` | `400`, `401 INVALID_CREDENTIALS` |
| `GET` | `/api/events` | User | — | `200` `Event[]` (upcoming) | `401` |
| `GET` | `/api/events/search` | User | query params | `200` `Event[]` | `400`, `401` |
| `POST` | `/api/events` | Admin | event fields | `201` `Event` | `400`, `401`, `403`, `409 EVENT_CODE_EXISTS` |
| `PUT` | `/api/events/:id` | Admin | event fields | `200` `Event` | `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/api/events/:id` | Admin | — | `204` | `401`, `403`, `404` |
| `POST` | `/api/events/:id/book` | User | `{ tickets }` | `201` `Booking` | `400 INVALID_TICKET_COUNT` / `NOT_ENOUGH_SEATS` / `EVENT_ALREADY_STARTED`, `401`, `404` |
| `POST` | `/api/events/:id/add-seats` | Admin | `{ seats }` | `200` `Event` | `400`, `401`, `403`, `404` |
| `GET` | `/api/bookings/me` | User | — | `200` `Booking[]` | `401` |
| `POST` | `/api/bookings/:id/cancel` | Owner | — | `200` `Booking` | `400 EVENT_ALREADY_STARTED`, `401`, `403 NOT_BOOKING_OWNER`, `404`, `409 BOOKING_ALREADY_CANCELLED` |
| `GET` | `/api/health` | — | — | `200` `{ status: "ok" }` | — |

Error body (all errors):
```json
{
  "error": {
    "code": "NOT_ENOUGH_SEATS",
    "message": "Only 3 seats are available for this event."
  }
}
```

---

## Appendix B — Business Rules → Test Map

| Rule (from brief) | Where enforced | Tests (phase) |
| --- | --- | --- |
| Unique event code on add | `events.service.create` + DB unique index | Phase 9 |
| Unique event code on update | `events.service.update` | Phase 12 |
| Tickets: whole number ≥ 1 | zod schema + DB check | Phase 13 |
| Tickets ≤ seats available | conditional update in transaction | Phase 13 |
| Invalid request → seats unchanged | assertions after every invalid case | Phase 13 |
| No booking past/started events | service check + `dateTime > now` in update | Phase 13 |
| Booking record fields + `total = price × tickets` at booking time | `bookings.service.book` | Phase 13, 12 (price change) |
| Status confirmed / cancelled | enum `BookingStatus` | Phase 13, 16 |
| Only owner can cancel | `where: { userId }` + 403 | Phase 16 |
| Cancel only before event starts | service check | Phase 16 |
| Cancel returns seats | transaction increment | Phase 16 |
| Cannot cancel twice | status check + 409 | Phase 16 |
| Admin-only create/update/delete/add-seats | `requireAdmin` | Phases 8, 9, 12, 14 |
| Book button disabled if sold out / started | `EventCard` | Phase 21 |
| Cancel button only on cancellable bookings | `canCancel` + `MyBookingsPage` | Phases 15, 24 |

---

## Appendix C — Commit Message Conventions

Format: `type(scope): short imperative summary`

| Type | Use for |
| --- | --- |
| `test` | Adding failing tests (the red step) |
| `feat` | New behaviour that makes tests pass (the green step) |
| `refactor` | Restructuring with tests still green |
| `fix` | Bug fix (ideally with a regression test first) |
| `chore` | Tooling, config, deps |
| `docs` | README, guides, reports, prompts |
| `style` | Visual/CSS or formatting-only changes |

Rules of thumb:
- Subject ≤ 72 chars, imperative ("add", not "added")
- Body explains why and, if AI helped, how you used it
- Two blank lines, then `Co-authored-by:` trailer when AI was involved
- Commit after every red, green and refactor step — small commits narrate the journey
