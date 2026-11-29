# TrexolyteTech MySQL schema audit

## Source reviewed
The bootstrap schema was inferred from legacy SQL queries examined during migration. The project does not ship legacy source files. No `.sql` database dump or authoritative table definitions were available, so this is not a verified copy of the production schema.

## Tables included
`user_details`, `user_role`, `assigned_role`, `projects`, `project_roles`, `project_assignments`, `expense_types`, `attendance_details`, `track_user_details`, `user_break_logs`, `userwise_expense_amount`, `holidays`, `leave_track_details`, `leave_track_documents`, `expense_heads`, `expense_track`, `expense_track_details`, `expense_track_documents`, `expense_details`, `expense_requisition_details`, `requisitions`, `work_reports`, `tokens`, and `requisition_root` (bootstrap helper).

Notification and push-token tables and API routes are intentionally excluded from this simplified build.

## Legacy compatibility columns added

The bootstrap schema now includes the legacy column names observed in the source SQL statements, including `u_fname`, `u_email`, `u_pass`, `u_mob`, `ass_role_del`, `login_timestamp`, `login_lat_long`, `is_logged_out`, `leave_track_*`, `expense_track_*`, `expense_product_*`, `requisition_*`, and `work_reports.user_id/date/project_name/work_details`.

## Important limitations
- This is a **source-derived bootstrap schema**, not a verified clone of the original production database. The legacy source references columns and joins, but does not define every original datatype, nullability, index, default, or relationship.
- Authentication uses the `tokens` table; push-token tables are excluded.
- Legacy endpoint variants may use different columns. A schema cannot replace missing business logic.
- The `user_details` password column is generic and does not prescribe a hash format. Keep existing password compatibility in mind; migrate to a modern password hash after a controlled reset/migration plan.
- Foreign keys are intentionally not enforced in this bootstrap because the source has inconsistent naming and legacy data may contain orphan rows. Add verified constraints only after checking production data.
- Fields with alternative names are included where the legacy API used different naming conventions. Remove unused aliases only after endpoint-by-endpoint testing.

## Before production
1. Create a backup of the existing Hostinger database.
2. Import `schema.sql` into a **new empty test database**, not over the live database.
3. Run all endpoint tests using realistic test users, projects, attendance, leave, expense, requisition, and work-report records.
4. Compare `SHOW CREATE TABLE` from the legacy production database with this schema and adjust types, column names, indexes, and uniqueness rules.
5. Only then migrate data and switch the app's `DB_NAME` / API base URL.

## Legacy column references
Observed key columns include `user_details.u_id/user_id/u_email/u_pass/u_mob/u_active/device_id/device_detail`, `project_assignments.u_id/expense_type_id/proj_role_id`, `attendance_details.attn_id`, `track_user_details.u_id/attn_id/lat/long/timestamp`, and `tokens.user_id/token/expires_at/expiry_flag`.
