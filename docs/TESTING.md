# Testing guide

## API unit tests

```bash
cd api
npm run test:unit
```

These tests cover venue-timezone date boundaries and normal/peak price calculation.

## API E2E tests

Create an isolated PostgreSQL database whose name contains `test`, apply migrations and run:

```bash
cd api
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/football_booking_test?schema=public
npm run db:migrate
npm run test:e2e
```

The E2E suite resets only the `bookings` table and refuses non-test database URLs. It covers the catalogue, input validation, persistence, lookup, cancellation and simultaneous overlapping requests.

## Client tests

```bash
cd client
npm test
```

## Full static checks

```bash
cd api && npm run typecheck && npm run lint && npm run build
cd ../client && npm run typecheck && npm run lint && npm run build
```

GitHub Actions runs all checks from clean installs and audits production dependencies on every push to `main` and every pull request.
