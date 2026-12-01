# Project memory

## Product intent & audience

- Full-stack application: `frontend/` (npm-built) and `backend/` (has sign-in and data pages; requires database credentials).
- Audience not yet specified.

## Brand personality & voice

- Not yet inferred from available context.

## Visual design & UX direction

- Not yet inferred from available context.

## Decisions, constraints & rationale

- Deployment pipeline runs npm commands from project root `/home/project/`.
- Added root `package.json` to fix deployment failure: builds frontend from `frontend/`, installs and starts backend from `backend/`.
- Root build command verified to run successfully end-to-end.
- Backend needs database credentials configured on the hosting side for full functionality (sign-in, data pages).
- Frontend also builds independently via `npm run build` inside `frontend/`.

## Open questions & assumptions

- Meaning of "koro" unclear — possibly a feature name or shorthand; needs clarification if referenced again.
- Backend details (framework, API structure, database type) unknown.
- Full project structure beyond `frontend/` and `backend/` unknown.