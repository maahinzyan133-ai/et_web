# Express API

Node.js 20+ / Express / MySQL. The frontend is maintained separately in `../frontend`.

From this directory, copy `.env.example` to `.env`, configure the test database, then run:

```powershell
npm install
npm run dev
```

Run `npm run check` to syntax-check the backend. For production, run `npm run build` to build the sibling `../frontend` into `backend/dist` and check the API, then run `npm start`. The deployment build must include the `frontend/` source. `GET /api/health` checks the MySQL connection.

The schema in `database/schema.sql` is inferred, not a verified copy of the production schema. Test endpoints against a restored database before production use. The API uses native Express routes such as `/api/login`, `/api/dashboard`, and `/api/expenses-add`. No legacy server runtime or source dependency is used.

To bootstrap the first admin, edit the placeholders in `database/create-admin.sql` and run it against the selected database. It assigns role ID `1`. The setup script creates a legacy MD5 hash, which the API upgrades to bcrypt after the first successful login. New accounts and password changes use bcrypt.
