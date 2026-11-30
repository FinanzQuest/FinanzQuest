-- =============================================================================
-- users.special_roles_admin_guard (trigger on users.special_roles)
-- Depends on: users.special_roles, users.special_roles_admin_guard
--             (04-functions/users/special_roles_admin_guard.sql)
-- Trigger definition only: no self-revoke, no revoking the last admin.
-- =============================================================================

DROP TRIGGER IF EXISTS special_roles_admin_guard ON users.special_roles;
CREATE TRIGGER special_roles_admin_guard
BEFORE DELETE OR UPDATE ON users.special_roles
FOR EACH ROW
EXECUTE FUNCTION users.special_roles_admin_guard();
