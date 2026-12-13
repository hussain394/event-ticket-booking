# Test Report

Generated from the local test suite on 2026-12-12.

## Summary

| Suite | Test files | Tests passed | Status |
|---|---:|---:|---|
| Backend (Jest + Supertest) | 17 | 87 | PASS |
| Frontend (Vitest + React Testing Library) | 8 | 26 | PASS |

## Coverage

| Suite | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Backend | 95.68% | 87.69% | 100% | 95.65% |
| Frontend | 77.24% | 75.86% | 62.50% | 81.01% |

Coverage targets: backend ≥90% lines and frontend ≥70% lines. Both targets were met. Raw coverage artifacts are available in `backend/coverage/` and `frontend/coverage/`.

## Backend Coverage Highlights

- Authentication, events, bookings, routes, schemas, mappers, and services are covered by unit and integration tests.
- The suite verifies JWT authentication, role guards, atomic ticket decrements, booking cancellation, concurrency, event filtering, validation, and API hardening.
- 17 test suites and 87 tests pass against the isolated `ticket_booking_test` PostgreSQL database.

## Frontend Coverage Highlights

- Auth context and route guards, login/register, event dashboard, search, booking modal, my bookings, and admin event management are covered.
- 8 test files and 26 tests pass under jsdom with MSW-ready API boundaries.
- Known gaps: lower-level API helper branches and a few modal/navigation branches remain less covered, but the primary user flows are exercised.

## Commands

```bash
cd backend
npm test
npm run test:coverage

cd ../frontend
npm test
npm run test:coverage
```
