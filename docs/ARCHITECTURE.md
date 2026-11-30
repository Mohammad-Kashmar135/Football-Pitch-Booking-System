# Architecture and concurrency

## Components

- The React client renders the catalogue, availability, booking and management flows.
- NestJS owns validation, availability, pricing, status and cancellation rules.
- Prisma provides typed PostgreSQL access.
- PostgreSQL is the durable source of truth for bookings.

Pitch metadata is currently a small static catalogue in `api/src/data/data.ts`. Moving it into PostgreSQL later does not change the booking contract.

## Double-booking protection

Booking creation uses two complementary controls:

1. A PostgreSQL transaction obtains an advisory lock derived from `pitchId + bookingDate`, then checks overlap and inserts the booking.
2. The database migration defines a GiST exclusion constraint over pitch, date and the `[startHour, endHour)` range for confirmed bookings.

The transaction gives callers a clean HTTP `409`; the constraint remains the final invariant if application logic changes or multiple API instances race. Cancelling changes status to `CANCELLED`, so the excluded time range becomes available without deleting history.

## Time handling

Calendar dates and hours are venue-local concepts. `VENUE_TIME_ZONE` is an IANA zone (default `Asia/Damascus`) and Luxon converts venue time to an instant when comparing deadlines. Database booking dates use PostgreSQL `DATE`, avoiding accidental UTC day shifts.

## Security model

- DTO validation strips ambiguity and rejects unknown properties.
- Booking codes contain 128 bits of cryptographic randomness.
- Lookup requires both code and phone, with identical not-found responses.
- Sensitive endpoints are rate limited.
- Helmet applies common HTTP security headers.
- CORS accepts only configured origins.
- Unexpected errors are logged server-side and returned as generic messages.
- Database constraints protect hours, duration, non-negative prices and overlap.

The V1 customer flow is intentionally accountless. A future staff/admin interface should add authenticated identities, RBAC and audit logging rather than reusing confirmation codes as staff authorization.
