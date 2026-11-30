# Football Pitch Booking System

[![CI](https://github.com/Mohammad-Kashmar135/Football-Pitch-Booking-System/actions/workflows/ci.yml/badge.svg)](https://github.com/Mohammad-Kashmar135/Football-Pitch-Booking-System/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/License-Proprietary-lightgrey)](LICENSE)

A full-stack football pitch reservation platform built with React, NestJS, PostgreSQL and Prisma. Customers can explore pitches, see real-time availability, receive server-calculated prices, create bookings, retrieve them securely, and cancel within the permitted window.

The booking path is protected against double-booking at both application and database levels, including concurrent requests handled by separate API instances.

## Technology

| Layer | Stack |
|---|---|
| Client | React 18, React Router 7, Vite 8, TypeScript |
| API | NestJS 11, REST, DTO validation, Swagger/OpenAPI |
| Data | PostgreSQL 16, Prisma 6, exclusion constraints |
| Security | Helmet, CORS allowlist, rate limiting, non-enumerable booking lookup |
| Quality | Jest, Supertest, Vitest, ESLint, GitHub Actions |

## Features

- Four football pitches with separate opening hours and normal/peak pricing.
- Availability calendar for today through the next 14 days.
- One- or two-hour consecutive reservations.
- Price calculation performed exclusively by the API.
- Persistent PostgreSQL bookings that survive server restarts.
- Transaction-level locking and a PostgreSQL exclusion constraint preventing overlapping active reservations.
- Cryptographically generated 128-bit booking codes.
- Booking retrieval using both confirmation code and customer phone number.
- Cancellation until two hours before kick-off; cancelled slots become available immediately.
- Venue-aware date calculations using an explicit IANA timezone.
- Responsive and accessible customer interface.
- Swagger UI at `/api/docs` in development.

## Architecture

```mermaid
flowchart LR
    Browser[React client] -->|REST /api| API[NestJS API]
    API --> Validation[DTO validation]
    API --> Pricing[Pricing service]
    API --> Booking[Booking service]
    Booking -->|transaction + advisory lock| DB[(PostgreSQL)]
    DB -->|exclusion constraint| Booking
```

The API remains the source of truth for availability, price, booking status and cancellation eligibility. The client never decides whether a slot is actually available.

## Repository layout

```text
Football-Pitch-Booking-System/
├── api/
│   ├── prisma/              Prisma schema and SQL migration
│   ├── src/                 NestJS modules and unit tests
│   └── test/                PostgreSQL-backed E2E tests
├── client/
│   └── src/                 React application and unit tests
├── docs/                    API, architecture, deployment and testing guides
├── .github/workflows/       Continuous integration
├── .env.example             API environment template
└── compose.yaml             Local PostgreSQL service
```

## Quick start

### Requirements

- Node.js 20.19 or newer; Node 22 LTS is recommended.
- npm 10 or newer.
- PostgreSQL 14 or newer, or Docker with Compose.

### 1. Start PostgreSQL

```bash
docker compose up -d db
```

If PostgreSQL is already installed, create a database and update `DATABASE_URL` instead.

### 2. Configure and run the API

```bash
cp .env.example api/.env
cd api
npm ci
npm run prisma:generate
npm run db:migrate
npm run start:dev
```

The API starts at `http://localhost:3000/api`; Swagger is available at `http://localhost:3000/api/docs`.

### 3. Run the client

In a second terminal:

```bash
cd client
cp .env.example .env
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to the backend during development.

## Commands

| Directory | Command | Purpose |
|---|---|---|
| `api` | `npm run start:dev` | Run the API with watch mode |
| `api` | `npm run build && npm run start:prod` | Build and run the production API |
| `api` | `npm run db:migrate` | Apply committed database migrations |
| `api` | `npm run typecheck` / `npm run lint` | Static checks |
| `api` | `npm run test:unit` / `npm run test:e2e` | Unit and PostgreSQL E2E tests |
| `client` | `npm run dev` / `npm run build` | Develop or build the web client |
| `client` | `npm run typecheck` / `npm run lint` / `npm test` | Client quality checks |

## Configuration

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | required | PostgreSQL connection URL |
| `PORT` | `3000` | API port |
| `CLIENT_URL` | `http://localhost:5173` | Comma-separated CORS origins |
| `VENUE_TIME_ZONE` | `Asia/Damascus` | IANA timezone used for booking rules |
| `SWAGGER_ENABLED` | `true` | Set to `false` to disable Swagger UI |
| `TRUST_PROXY` | `false` | Set to `true` behind one trusted reverse proxy |
| `VITE_API_URL` | `/api` | Client API base URL |

Do not commit real credentials. Production secrets belong in the deployment platform's secret manager.

## Testing and quality

The repository includes 13 automated tests covering date boundaries, pricing, persistence, lookup, cancellation, input validation, and concurrent double-booking prevention. CI performs clean installs, type checking, linting, tests, production builds and dependency audits for both applications.

E2E tests refuse to run unless `DATABASE_URL` contains `test`:

```bash
cd api
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/football_booking_test?schema=public npm run db:migrate
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/football_booking_test?schema=public npm run test:e2e
```

## Documentation

- [API reference](docs/API.md)
- [Architecture and concurrency](docs/ARCHITECTURE.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Testing guide](docs/TESTING.md)

## License

Copyright © 2026 Mohammad Kashmar. All rights reserved. The public source is available for evaluation; reuse or commercial distribution requires prior written permission. See [LICENSE](LICENSE).
