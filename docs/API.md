# API reference

Base URL: `/api`. Requests and responses use JSON. Validation failures return one stable message:

```json
{ "message": "Human-readable explanation" }
```

Swagger UI is available at `/api/docs` unless `SWAGGER_ENABLED=false`.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/pitches` | List pitches and pricing |
| `GET` | `/pitches/:pitchId` | Get one pitch |
| `GET` | `/pitches/:pitchId/availability?date=YYYY-MM-DD` | Get hourly availability |
| `GET` | `/pitches/:pitchId/quote?date=...&startTime=HH:00&durationHours=1` | Calculate a price |
| `POST` | `/bookings` | Create a booking |
| `POST` | `/bookings/find` | Retrieve a booking using code and phone |
| `PATCH` | `/bookings/:code/cancel` | Cancel an eligible booking |

## Create booking

```http
POST /api/bookings
Content-Type: application/json
```

```json
{
  "pitchId": "pitch-a",
  "date": "2026-12-05",
  "startTime": "18:00",
  "durationHours": 2,
  "customerName": "Example Customer",
  "customerPhone": "+963912345678"
}
```

`durationHours` must be the JSON number `1` or `2`; numeric strings are rejected. Price and end time are calculated by the server. A conflict returns HTTP `409`.

## Booking rules

- Dates range from the venue's current local day through 14 days ahead.
- Start times are whole hours inside the selected pitch's opening hours.
- A slot that already started cannot be booked.
- Active reservations for the same pitch cannot overlap.
- Cancellation is allowed only while the booking is confirmed and more than two hours remain.
- Lookup and cancellation require the exact booking code and normalized phone number.

## Status codes

| Code | Meaning |
|---|---|
| `200` | Successful read, quote, lookup or cancellation |
| `201` | Booking created |
| `400` | Validation or booking-rule failure |
| `404` | Pitch, endpoint or matching booking not found |
| `409` | Slot conflict or concurrent update |
| `429` | Rate limit reached |
| `500` | Unexpected server error |
