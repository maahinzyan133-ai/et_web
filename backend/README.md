# Express API

Node.js 20+ / Express / MySQL. The frontend is maintained separately in `../frontend`.

From this directory, copy `.env.example` to `.env`, configure the test database, then run:

```powershell
npm install
npm run dev
```

Run `npm run check` to syntax-check the backend. For production, run `npm run build` to build the sibling `../frontend` into `../frontend/dist` and check the API, then run `npm start`. The deployment must include both `backend/` and `frontend/` as sibling directories. `GET /api/health` checks the MySQL connection.

The schema in `database/schema.sql` is inferred, not a verified copy of the production schema. Test endpoints against a restored database before production use. Legacy `.php` suffixes are API URL aliases only; no PHP runtime is required.

To bootstrap the first admin, edit the placeholders in `database/create-admin.sql` and run it against the selected database. It assigns role ID `1`. The script uses MD5 only because the current login API expects that legacy format; migrate authentication to a modern password hash before production.
