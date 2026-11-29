# Express API

Node.js 20+ / Express / MySQL. The frontend is maintained separately in `../frontend`.

From this directory, copy `.env.example` to `.env`, configure the test database, then run:

```powershell
npm install
npm run dev
```

Run `npm run check` to syntax-check the backend. `GET /api/health` checks the MySQL connection. Production mode serves the built frontend from `../frontend/dist`.

The schema in `database/schema.sql` is inferred, not a verified copy of the production schema. Test endpoints against a restored database before production use. Legacy `.php` suffixes are API URL aliases only; no PHP runtime is required.
