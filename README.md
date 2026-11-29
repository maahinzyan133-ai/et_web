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

Run `npm run build` inside `backend/` to build the UI into `backend/dist` and syntax-check the API, then run `npm start` inside `backend/`. The deployment build must include the `frontend/` source.

The application uses React, Express, and MySQL only. There is no PHP runtime or PHP source dependency. Password-recovery OTP requires an email provider and currently returns `501`.

## Create the first admin user

After importing the schema, edit the four values at the top of [`backend/database/create-admin.sql`](backend/database/create-admin.sql), then run that script once against the selected database. It creates or updates the account and assigns role ID `1` (`Admin`). Sign in with the email and password you entered.

The API accepts existing MD5 and bcrypt password hashes. It upgrades MD5 hashes to bcrypt after a successful login, and new accounts/password changes use bcrypt. The bootstrap SQL uses `MD5()` only for first-admin setup; that hash is upgraded at the first successful login.
