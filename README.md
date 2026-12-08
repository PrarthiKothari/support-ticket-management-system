# Support Ticket Management System (Backend API)

A RESTful backend API for managing support tickets with session-based authentication, role-based access control (`USER` and `ADMIN`), user and admin ticket dashboards, soft deletion workflows, and interactive OpenAPI/Swagger documentation.

---

## Table of Contents

- [Technology Choices](#technology-choices)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup & Running From Scratch](#setup--running-from-scratch)
- [Environment Configuration (`.env.example`)](#environment-configuration-envexample)
- [Database Schema, Migrations & Sample Data](#database-schema-migrations--sample-data)
- [Demo Credentials](#demo-credentials)
- [API Documentation (Swagger / OpenAPI)](#api-documentation-swagger--openapi)
- [API Endpoints Reference](#api-endpoints-reference)
- [Available Scripts](#available-scripts)
- [Future Enhancements](#future-enhancements)
- [AI Assistance Disclosure](#ai-assistance-disclosure)

---

## Technology Choices

| Area | Technology | Why It Was Chosen |
| --- | --- | --- |
| **Framework** | [NestJS v12](https://nestjs.com/) (`@nestjs/core`, `@nestjs/platform-express`) | Modular architecture with dependency injection, global pipes, and clean separation of controllers, services, DTOs, and entities. |
| **Authentication** | `@nestjs/authentication` + `express-session` | Global `AuthenticationGuard` with `@Public()` opt-out, `@CurrentUser()` parameter decorator, `scrypt` password hashing (`PasswordHasher`), and HMAC-signed `HttpOnly` session cookies (`sid`) via `express-session`. |
| **Authorization** | `@nestjs/authorization` | Global `AuthorizationGuard` enforcing deny-by-default routes via declarative `@Policy()` classes (`UserPolicy`, `TicketPolicy`), `@Can()` route checks, and record-level `AuthorizationService.authorize()` ownership checks. |
| **Database & ORM** | PostgreSQL + TypeORM (`pg`, `@nestjs/typeorm`) | Strong relational modeling (`users`, `tickets`), explicit SQL migrations (`synchronize: false`), and built-in `@DeleteDateColumn()` soft deletion. |
| **Validation** | `class-validator`, `class-transformer`, `zod` | DTO input validation (`whitelist: true`, `forbidNonWhitelisted: true`) on every request and `zod` schema validation for environment variables at startup. |
| **API Docs** | `@nestjs/swagger` | Auto-generated OpenAPI 3.0 UI (`/api/docs`), JSON (`/api/docs/json`, `/api/docs-json`), and YAML (`/api/docs/yaml`) with cookie-auth support and input examples. |

---

## Project Structure

```text
src/
├── app.controller.ts               # Public health check endpoint (GET /)
├── app.module.ts                   # Root module, env validation (zod), TypeORM, Auth & Authz modules
├── app.service.ts
├── main.ts                         # Express session middleware, ValidationPipe, CORS, Swagger setup
├── auth/
│   ├── auth.controller.ts          # POST /auth/register, POST /auth/login, POST /auth/logout
│   ├── auth.module.ts
│   ├── auth.service.ts             # Password hashing/verification & user sanitization
│   ├── session-auth.provider.ts    # Bridges express-session userId to @nestjs/authentication
│   └── dto/
│       ├── login.dto.ts
│       └── register.dto.ts
├── users/
│   ├── users.controller.ts         # GET /users (Admin only)
│   ├── users.module.ts
│   ├── users.service.ts            # User lookup, regular user creation, startup admin seeding
│   ├── entities/
│   │   ├── role.enums.ts           # Role enum: ADMIN | USER
│   │   └── user.entity.ts          # users table entity
│   └── policies/
│       └── user.policy.ts          # Authorization policy for user management
├── tickets/
│   ├── tickets.controller.ts       # User & Admin ticket dashboard endpoints
│   ├── tickets.module.ts
│   ├── tickets.service.ts          # CRUD, pagination, sorting, filtering, status counts, soft delete
│   ├── dto/
│   │   ├── create-ticket.dto.ts
│   │   ├── get-tickets-query.dto.ts
│   │   ├── request-delete-ticket.dto.ts
│   │   ├── update-ticket-status.dto.ts
│   │   └── update-ticket.dto.ts
│   ├── entities/
│   │   ├── ticket-status.enum.ts   # TicketStatus (Open, In Progress, Resolved) & TicketPriority
│   │   └── ticket.entity.ts        # tickets table entity with soft-delete & delete-request columns
│   └── policies/
│       └── ticket.policy.ts        # Ownership & role rules for tickets
├── database/
│   ├── create-database.ts          # Creates the PostgreSQL database if it does not exist
│   ├── data-source.ts              # TypeORM DataSource for CLI migrations and seeding
│   ├── seed.ts                     # Idempotent seed script (admin + sample users & tickets)
│   └── migrations/
│       ├── 1700000000000-InitialSchema.ts
│       └── 1700000000001-CreateTicketsTable.ts
└── types/
    └── express-session.d.ts        # SessionData augmentation (userId)
```

---

## Prerequisites

- **Node.js** `v20+` (tested on `v24`)
- **npm** `v10+`
- **PostgreSQL** `v14+` running locally (or accessible via network)

---

## Setup & Running From Scratch

Follow these steps in order on a clean machine:

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update the PostgreSQL password, `SESSION_SECRET`, and initial admin credentials:

```bash
# Linux / macOS
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

### 3. Initialize the Database (Create DB, Run Migrations & Seed Data)

Make sure your PostgreSQL server is running, then execute the one-command setup script:

```bash
npm run db:setup
```

This runs the following steps in sequence:
1. `npm run db:create` (`tsx src/database/create-database.ts`): creates the database specified by `DB_NAME` if it does not already exist.
2. `npm run migration:run`: executes all pending TypeORM migrations (`InitialSchema` and `CreateTicketsTable`).
3. `npm run db:seed` (`tsx src/database/seed.ts`): seeds the administrator account (from `ADMIN_EMAIL` / `ADMIN_PASSWORD`), two sample regular users, and five sample tickets.

### 4. Start the Application

```bash
npm run start:dev
```

### 5. Verify It Is Running

- Health check: `GET http://localhost:3000/` → returns `Ticket management system is running`
- Swagger UI: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/docs/json` (or `http://localhost:3000/api/docs-json`)

---

## Environment Configuration (`.env.example`)

Use [`.env.example`](./.env.example) as a template:

```env
# Application
NODE_ENV=development
PORT=3000
FRONTEND_URL=http://localhost:3001

# PostgreSQL Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_postgres_password
DB_NAME=support_ticket_management_system

# Session Signing Secret (generate a strong random string)
SESSION_SECRET=replace-with-a-strong-random-secret

# Initial Seeded Administrator Account
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin@12345
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test`. Enables `secure` cookies & `trust proxy` in `production`. |
| `PORT` | No | `3000` | HTTP server port. |
| `FRONTEND_URL` | No | `http://localhost:3001` | Allowed CORS origin (with credentials). |
| `DB_HOST` | Yes | - | PostgreSQL host. |
| `DB_PORT` | No | `5432` | PostgreSQL port. |
| `DB_USERNAME` | Yes | - | PostgreSQL username. |
| `DB_PASSWORD` | Yes | - | PostgreSQL password. |
| `DB_NAME` | Yes | - | PostgreSQL database name. |
| `SESSION_SECRET` | Yes | - | Secret key used by `express-session` to HMAC-sign the `sid` cookie. |
| `ADMIN_EMAIL` | Recommended | - | Email for the seeded `ADMIN` user. |
| `ADMIN_PASSWORD` | Recommended | - | Password for the seeded `ADMIN` user (min 8 chars). |

---

## Database Schema, Migrations & Sample Data

### Migrations

- [`1700000000000-InitialSchema.ts`](./src/database/migrations/1700000000000-InitialSchema.ts): enables `uuid-ossp`, creates `users_role_enum` (`ADMIN`, `USER`), `users` table, and `sessions` table.
- [`1700000000001-CreateTicketsTable.ts`](./src/database/migrations/1700000000001-CreateTicketsTable.ts): creates `tickets_status_enum` (`Open`, `In Progress`, `Resolved`), `tickets_priority_enum` (`Low`, `Medium`, `High`), and `tickets` table with `userId` foreign key (`ON DELETE CASCADE`), delete-request fields (`deleteRequested`, `deleteReason`, `deleteRequestedAt`), and soft-delete column (`deletedAt`).

Useful migration commands:

```bash
# Check applied / pending migrations
npm run typeorm -- migration:show

# Run pending migrations
npm run migration:run

# Revert the last migration
npm run typeorm -- migration:revert
```

### Sample Seed Data (`src/database/seed.ts`)

Running `npm run db:seed` (idempotent) populates:
- **1 Administrator account** using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`.
- **2 Sample `USER` accounts**: `alice@example.com` and `bob@example.com`.
- **5 Sample Tickets** covering all 3 statuses (`Open`, `In Progress`, `Resolved`), all 3 priorities (`Low`, `Medium`, `High`), and one ticket already flagged with `deleteRequested: true` for testing the admin soft-delete flow.

---

## Demo Credentials

> Note: Passwords in registration must be at least 8 characters and include 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character (`@$!%*?&`).

| Role | Email | Password | Source |
| --- | --- | --- | --- |
| **ADMIN** | Value of `ADMIN_EMAIL` in `.env` (e.g., `admin@example.com`) | Value of `ADMIN_PASSWORD` in `.env` (e.g., `Admin@12345`) | `.env` / `seed.ts` & `UsersService.onModuleInit` |
| **USER** | `alice@example.com` | `Password@123` | `npm run db:seed` |
| **USER** | `bob@example.com` | `Password@123` | `npm run db:seed` |

---

## API Documentation (Swagger / OpenAPI)

- **Swagger UI:** `http://localhost:3000/api/docs`
- **OpenAPI JSON:** `http://localhost:3000/api/docs/json` and `http://localhost:3000/api/docs-json`
- **OpenAPI YAML:** `http://localhost:3000/api/docs/yaml`

Because Swagger UI is configured with `withCredentials: true`, executing `POST /auth/login` or `POST /auth/register` directly in Swagger UI stores the signed `sid` cookie in your browser and automatically authenticates subsequent requests in the UI.

---

## API Endpoints Reference

### App & Auth

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Health check (`Ticket management system is running`). |
| `POST` | `/auth/register` | Public | Register a new user (role is always set to `USER` for new registrations) and start a session. |
| `POST` | `/auth/login` | Public | Authenticate with email & password and start a session. |
| `POST` | `/auth/logout` | Authenticated | Destroy the current session and clear the `sid` cookie. |

### Users

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/users` | `ADMIN` only | List all registered users (excludes `passwordHash`). |

### Tickets: User & Admin Dashboards

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/tickets` | Authenticated | Create a new ticket (defaults to status `Open`, owner set from session). |
| `GET` | `/tickets` | Authenticated | View the signed-in user's own tickets with `status`, `priority`, `search` (title), `sortBy`, `sortOrder`, `page`, `limit`, and `statusCounts`. |
| `GET` | `/tickets/admin` | `ADMIN` only | View all users' tickets (with `user` relation) using filtering, title search, sorting, pagination, and `statusCounts`. |
| `GET` | `/tickets/delete-requests` | `ADMIN` only | List all tickets flagged by users with `deleteRequested = true`. |
| `GET` | `/tickets/:id` | Owner or `ADMIN` | View details of a specific ticket (`403` if another user's ticket). |
| `PATCH` | `/tickets/:id` | Owner `USER` only | Edit own ticket's `title`, `description`, or `priority` (`403` for `ADMIN` and other users). |
| `POST` | `/tickets/:id/request-delete` | Owner `USER` only | Request admin deletion for own ticket with optional `reason` (`403` for `ADMIN` and other users). |
| `PATCH` | `/tickets/:id/status` | `ADMIN` only | Update ticket status (`Open`, `In Progress`, `Resolved`). |
| `DELETE` | `/tickets/:id` | `ADMIN` only | Soft delete a ticket (`deletedAt` timestamp set via TypeORM `softDelete`). |

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run build` | Compile TypeScript to `dist/` using `nest build`. |
| `npm run start:dev` | Run the app in watch mode. |
| `npm run start:prod` | Run the compiled app (`node dist/main`). |
| `npm run lint` | Run `oxlint --type-aware` across `src/` and `test/`. |
| `npm run format` | Format `src/` and `test/` with Prettier. |
| `npm run db:create` | Create the PostgreSQL database if missing. |
| `npm run migration:run` | Run pending TypeORM migrations. |
| `npm run db:seed` | Seed admin account + sample users and tickets. |
| `npm run db:setup` | Run `db:create`, `migration:run`, and `db:seed`. |

---

## Future Enhancements

The following improvements are planned for future versions of the project:

1. **Persistent Session Management:** Replace the default in-memory session store with a persistent solution to maintain sessions across server restarts and support multiple server instances.
2. **Improved Test Coverage:** Add proper unit test mocks and update E2E tests to match the current API responses.
3. **User Account Management:** Add endpoints for viewing and updating user profiles, password resets, and email verification.
4. **Additional Ticket Features:** Extend ticket management with comments, file attachments, assignee support, and options to view or restore deleted tickets.
5. **Security Improvements:** Introduce rate limiting for authentication routes to help prevent abuse and brute-force login attempts.

---

## AI Assistance Disclosure
- The application's requirements, business logic, and core workflows were defined independently, with AI tools used to support parts of the backend development workflow, including initial implementation, boilerplate generation, documentation, and configuration.
- AI-generated implementations were manually reviewed, refined, and adapted to ensure that authentication, authorization, session management, database models, migrations, API endpoints, and access-control policies aligned with the defined business requirements.
- Validation included reviewing application behavior, testing API integrations, debugging implementation issues, and verifying the consistency of database operations and authorization workflows.

---
## Author

**Prarthi Kothari**

- **GitHub:** [github.com/PrarthiKothari](https://github.com/PrarthiKothari)
- **LinkedIn:** [LinkedIn Profile](https://www.linkedin.com/in/prarthi-kothari28/)
