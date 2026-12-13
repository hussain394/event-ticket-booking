# Tixly — Event Ticket Booking System

![Node](https://img.shields.io/badge/Node.js-20%2B-339933)
![React](https://img.shields.io/badge/React-18-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748)

Tixly is a full-stack event ticket booking system with JWT authentication, role-based administration, searchable events, atomic seat booking/cancellation, and responsive React pages.

## Features

- Register/login with bcrypt password hashing and 1-day JWTs
- Browse, search, and filter upcoming events
- Book tickets with transactional inventory protection
- View and cancel personal bookings
- Admin create, edit, delete, and add-seat workflows
- Responsive desktop/mobile interfaces and accessible dialogs/forms

## Tech Stack

- Frontend: React 18, Vite, TypeScript, Tailwind CSS, React Router, Axios, Vitest, React Testing Library, MSW
- Backend: Node.js, Express, TypeScript, Prisma, PostgreSQL, Zod, Jest, Supertest
- Database tooling: PostgreSQL 16/18-compatible, pgAdmin 4

## Architecture

```text
Browser
  -> React Router + API client
  -> Express routes
  -> authentication/validation middleware
  -> thin controllers
  -> services and Prisma transactions
  -> PostgreSQL
```

## Prerequisites

- Node.js 20+
- PostgreSQL
- pgAdmin 4 (recommended)
- npm

## Database Setup

Follow `docs/database-setup.md` to create the `ticket_app` role and `ticket_booking_dev` / `ticket_booking_test` databases.

## Local Setup

### Backend

```bash
cd backend
cp .env.example .env
cp .env.example .env.test
# Set DATABASE_URL to ticket_booking_dev in .env
# Set DATABASE_URL to ticket_booking_test in .env.test
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Backend: `http://localhost:4000`

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Demo Credentials

- Admin: `admin@tickets.dev` / `Admin@123`
- User: `user@tickets.dev` / `User@123`

## API Reference

| Method | Endpoint | Auth | Success |
|---|---|---|---|
| POST | `/api/auth/register` | Public | 201 |
| POST | `/api/auth/login` | Public | 200 |
| GET | `/api/events` | User | 200 |
| GET | `/api/events/search` | User | 200 |
| POST | `/api/events` | Admin | 201 |
| PUT | `/api/events/:id` | Admin | 200 |
| DELETE | `/api/events/:id` | Admin | 204 |
| POST | `/api/events/:id/book` | User | 201 |
| POST | `/api/events/:id/add-seats` | Admin | 200 |
| GET | `/api/bookings/me` | User | 200 |
| POST | `/api/bookings/:id/cancel` | Owner | 200 |
| GET | `/api/health` | Public | 200 |

Errors use:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable text" } }
```

## Business Rules

- Event codes are stored uppercase and remain unique.
- Ticket quantities must be positive integers.
- Overselling is prevented with conditional seat decrements inside Prisma transactions.
- Past/started events cannot be booked or cancelled.
- Booking stores the price at purchase time as `Decimal(10,2)`; later event price changes do not alter it.
- Deleting an event cascades to its bookings.
- Only the booking owner can cancel it, and a cancelled booking cannot return seats twice.

## Design Decisions

| Topic | Decision | Reason |
|---|---|---|
| ORM | Prisma | Type-safe queries and migrations |
| IDs | UUID | Non-sequential public identifiers |
| Money | `Decimal(10,2)` | Avoid binary floating-point rounding |
| Auth | JWT Bearer + bcrypt | Stateless authentication and secure password storage |
| Roles | `USER` / `ADMIN` | Registration cannot self-promote |
| Validation | Zod | Shared request shape validation |
| Concurrency | Conditional transaction updates | Prevent overselling |
| Upcoming | `dateTime > now()` | Excludes past and started events |

## Testing

```bash
cd backend
npm test
npm run test:coverage

cd ../frontend
npm test
npm run test:coverage
```

Detailed current results are in `docs/test-reports/TEST_REPORT.md`.

## TDD Approach

Backend features follow red → green → refactor: failing Jest/Supertest tests are committed first, implementation follows, and cleanup preserves the passing suite. The Git history includes test, feature, and refactor commits for authentication, events, and bookings.

## Screenshots

### Login
![Login page](docs/screenshots/Screenshot%20(214).png)

### Registration
![Registration page](docs/screenshots/Screenshot%20(215).png)

### Events and search
![Events page](docs/screenshots/Screenshot%20(216).png)

### My bookings
![My bookings page](docs/screenshots/Screenshot%20(217).png)

### Admin events
![Admin events page](docs/screenshots/Screenshot%20(218).png)

### Create event
![Create event page](docs/screenshots/Screenshot%20(219).png)

### Admin event form
![Admin event form](docs/screenshots/Screenshot%20(220).png)

## My AI Usage

GitHub Copilot was used to generate and review TDD scaffolding, identify missing implementation areas, run tests/builds, and draft documentation. I verified AI-generated suggestions against the repository, database behavior, and test failures. In particular, Copilot suggested transaction patterns for concurrency; the final implementation was validated by integration and concurrency tests rather than accepted without evidence. It also helped produce coverage/report structure and completion checklists. AI output was reviewed and corrected where project conventions or test behavior differed.

The project prompts are documented in [prompts/prompt.md](prompts/prompt.md).

## Future Improvements

- Payments and refund flows
- Seat maps and ticket inventory tiers
- Email confirmations and reminders
- Pagination and server-side result metadata
- Deployment to hosted PostgreSQL and frontend/backend platforms
