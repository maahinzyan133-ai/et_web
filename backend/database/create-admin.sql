-- Bootstrap the first administrator in the selected database.
-- Replace every value below before running this script.
-- The current login API expects legacy MD5 password hashes; upgrade authentication
-- to a modern password hash before using this setup for a production deployment.

SET @admin_user_id = 'CHANGE_TO_A_UNIQUE_USER_ID';
SET @admin_name = 'Administrator';
SET @admin_email = 'CHANGE_TO_YOUR_EMAIL';
SET @admin_password = 'CHANGE_TO_A_LONG_UNIQUE_PASSWORD';

START TRANSACTION;

INSERT INTO user_role
  (role_id, role_name, description, created_at, role_is_del, role_active, role_parent, total_expense_amount)
VALUES
  (1, 'Admin', 'System administrator', NOW(), 0, 1, 0, 0)
ON DUPLICATE KEY UPDATE
  role_name = 'Admin',
  description = 'System administrator',
  role_is_del = 0,
  role_active = 1;

INSERT INTO user_details
  (user_id, u_fname, u_email, u_pass, u_active, u_is_del, u_created_at)
VALUES
  (@admin_user_id, @admin_name, @admin_email, MD5(@admin_password), 1, 0, NOW())
ON DUPLICATE KEY UPDATE
  u_id = LAST_INSERT_ID(u_id),
  u_fname = @admin_name,
  u_email = @admin_email,
  u_pass = MD5(@admin_password),
  u_active = 1,
  u_is_del = 0;

SET @admin_db_id = LAST_INSERT_ID();

INSERT INTO assigned_role (u_id, role_id, ass_role_del, ass_role_created_at)
VALUES (@admin_db_id, 1, 0, NOW())
ON DUPLICATE KEY UPDATE
  role_id = 1,
  ass_role_del = 0,
  ass_role_created_at = NOW();

COMMIT;

-- Sign in with @admin_email and @admin_password after replacing the placeholders.
