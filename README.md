# TrexolyteTech

The application is split into two independently managed projects:

- `frontend/` — React and Vite application.
- `backend/` — Express API, MySQL schema, and database configuration.

## Requirements

Node.js 20+ and a MySQL 8.0+ or MariaDB 10.5+ database.

## Development

Create a test database and import [`backend/database/schema.sql`](backend/database/schema.sql). The schema is inferred from legacy queries, so compare it with your existing database before using real data.

In one terminal, start the API:

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run dev
```

Set the database credentials in `backend/.env`. In a second terminal, start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

Vite proxies `/api` requests to Express on port 3001. Run `npm run check` inside `backend/` to syntax-check the API.

## Production

Build the UI with `npm run build` inside `frontend/`, then run `npm start` inside `backend/`. Express serves the built files from `frontend/dist`.

The notifications module was removed. Legacy `.php` suffixes remain only as API URL aliases; no PHP runtime is required. Password-recovery OTP requires an email provider and currently returns `501`.
