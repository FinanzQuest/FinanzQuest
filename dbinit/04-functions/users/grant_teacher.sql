-- =============================================================================
-- users.grant_teacher(p_user_id)
-- Depends on: users.has_role (04-functions/users/), users.is_superuser_session,
--             users.special_roles, auth.users
-- -----------------------------------------------------------------------------
-- Legacy: the global teacher role is retired (spaces replace it) and grants
-- nothing any more; kept until the admin UI stops calling it. Platform admins
-- (or a superuser session) only. The is_super_admin update is scoped to
-- p_user_id (it used to flag every user).
-- =============================================================================

CREATE OR REPLACE FUNCTION users.grant_teacher(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT (users.has_role('admin') OR users.is_superuser_session()) THEN
        RAISE EXCEPTION 'Unauthorized: Admin role required'
            USING ERRCODE = '42501';
    END IF;

    INSERT INTO users.special_roles (user_id, user_role) VALUES (p_user_id, 'teacher');
    UPDATE auth.users SET is_super_admin = true WHERE id = p_user_id;
END;
$$ SECURITY DEFINER SET search_path = '';
