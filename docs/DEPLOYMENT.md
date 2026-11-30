# Deployment guide

## Build

```bash
cd api
npm ci
npm run prisma:generate
npm run db:migrate
npm run build

cd ../client
npm ci
npm run build
```

Serve `client/dist` as static files and proxy `/api` to the NestJS process. Keep both on one HTTPS origin so the client can use the default `/api` URL.

## Required production settings

```dotenv
NODE_ENV=production
DATABASE_URL=postgresql://USER:PASSWORD@DB_HOST:5432/football_booking?schema=public
CLIENT_URL=https://booking.example.com
VENUE_TIME_ZONE=Asia/Damascus
SWAGGER_ENABLED=false
TRUST_PROXY=true
```

Set `TRUST_PROXY=true` only when exactly one trusted reverse proxy sits in front of the API. Apply migrations as a release step before starting the new version.

Run the API with a process supervisor:

```bash
cd api
npm run start:prod
```

## nginx example

```nginx
server {
    listen 443 ssl http2;
    server_name booking.example.com;
    root /opt/football-booking/client/dist;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri /index.html;
    }
}
```

## Production checklist

- Use a managed PostgreSQL instance with automated backups and TLS.
- Store credentials in a secret manager, never in Git.
- Restrict database network access to the API service.
- Terminate HTTPS at the reverse proxy.
- Keep Swagger disabled unless it is intentionally public.
- Run CI and production dependency audits before deployment.
- Monitor HTTP 5xx/429 responses, process health and database capacity.
