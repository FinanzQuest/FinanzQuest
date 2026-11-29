-- =============================================================================
-- users.special_roles_admin_guard() (trigger function for users.special_roles)
-- Depends on: users.special_roles, auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- BEFORE DELETE OR UPDATE (07-triggers/users/special_roles_admin_guard.sql).
-- Covers users.revoke_role and direct table writes by platform admins alike:
-- a client session (auth.uid() set) can neither remove its own admin role
-- nor the last remaining admin role. Sessions without JWT claims (GoTrue
-- account deletion cascading from auth.users, cleanup jobs, migrations) are
-- not checked. An advisory lock serialises concurrent revokes, so two admins
-- revoking each other cannot leave zero admins (the check runs with a fresh
-- snapshot after the lock). Error 42501 (own role) / 55000 (last admin).
-- =============================================================================

CREATE OR REPLACE FUNCTION users.special_roles_admin_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF OLD.user_role <> 'admin'
     OR auth.uid() IS NULL
     OR (TG_OP = 'UPDATE' AND NEW.user_role = 'admin' AND NEW.user_id = OLD.user_id) THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  IF OLD.user_id = auth.uid() THEN
    RAISE EXCEPTION 'Du kannst dir die Admin-Rolle nicht selbst entziehen' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('users.special_roles_admin_guard'));
  IF NOT EXISTS (SELECT 1 FROM users.special_roles r
                 WHERE r.user_role = 'admin' AND r.user_id <> OLD.user_id) THEN
    RAISE EXCEPTION 'Der letzte Admin kann nicht entfernt werden' USING ERRCODE = '55000';
  END IF;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
