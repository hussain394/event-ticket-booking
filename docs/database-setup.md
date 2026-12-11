# PostgreSQL & pgAdmin 4 Setup Guide

This guide documents how to set up the local PostgreSQL databases and dedicated application role using **pgAdmin 4** (or SQL via `psql` / pgAdmin Query Tool).

## Prerequisites

- PostgreSQL 16+ installed and running on `localhost:5432`
- pgAdmin 4 installed and able to connect to your local PostgreSQL server (default superuser: `postgres`)

---

## 1. Create the `ticket_app` Login Role

The backend uses a dedicated role `ticket_app` with `CREATEDB` privilege. (`CREATEDB` is required so Prisma `migrate dev` can create and drop its temporary shadow database.)

### Option A — Using pgAdmin 4 UI
1. Open **pgAdmin 4** and connect to your local PostgreSQL server under **Servers**.
2. Right-click **Login/Group Roles** → **Create** → **Login/Group Role...**.
3. On the **General** tab, set **Name** to `ticket_app`.
4. On the **Definition** tab, enter a password (for local dev, e.g. `change_me`, and use the same password in your `.env` files).
5. On the **Privileges** tab, enable:
   - **Can login?** → `Yes`
   - **Create databases?** → `Yes`
6. Click **Save**.

### Option B — Using SQL (pgAdmin Query Tool or `psql`)
Open **Tools → Query Tool** while connected as `postgres` and run:

```sql
CREATE ROLE ticket_app WITH LOGIN PASSWORD 'change_me' CREATEDB;
```

---

## 2. Create Development and Test Databases

We keep local development and automated tests strictly separated:
- `ticket_booking_dev` — used when running the backend locally (`npm run dev`, `prisma db seed`).
- `ticket_booking_test` — used exclusively by Jest/Supertest (`npm test`); truncated before every test case.

### Option A — Using pgAdmin 4 UI
1. Right-click **Databases** → **Create** → **Database...**.
2. Set **Database** to `ticket_booking_dev` and **Owner** to `ticket_app`, then click **Save**.
3. Repeat for `ticket_booking_test` with **Owner** set to `ticket_app`.

### Option B — Using SQL (pgAdmin Query Tool or `psql`)
```sql
CREATE DATABASE ticket_booking_dev OWNER ticket_app;
CREATE DATABASE ticket_booking_test OWNER ticket_app;
```

---

## 3. Verify in pgAdmin 4

1. Refresh **Databases** in the pgAdmin Object Explorer.
2. Confirm both `ticket_booking_dev` and `ticket_booking_test` appear with owner `ticket_app`.
3. (Optional) Right-click each database → **Query Tool** and run `SELECT current_database(), current_user;` to confirm access.

---

## 4. Connection Strings (for `.env` files)

Never commit `.env` or `.env.test` to Git. Use these formats in `backend/.env` and `backend/.env.test` (replacing `change_me` with your chosen password):

```dotenv
# backend/.env (development)
DATABASE_URL="postgresql://ticket_app:change_me@localhost:5432/ticket_booking_dev?schema=public"

# backend/.env.test (automated tests)
DATABASE_URL="postgresql://ticket_app:change_me@localhost:5432/ticket_booking_test?schema=public"
```
