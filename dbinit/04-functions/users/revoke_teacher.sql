-- =============================================================================
-- users.revoke_teacher(p_user_id)
-- Depends on: users.has_role (04-functions/users/), users.is_superuser_session,
--             users.special_roles, auth.users
-- -----------------------------------------------------------------------------
-- Legacy: the global teacher role is retired (spaces replace it); kept until
-- the admin UI stops calling it. Platform admins (or a superuser session) only.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.revoke_teacher(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT (users.has_role('admin') OR users.is_superuser_session()) THEN
        RAISE EXCEPTION 'Unauthorized: Admin role required'
            USING ERRCODE = '42501';
    END IF;

    DELETE FROM users.special_roles WHERE user_id = p_user_id AND user_role = 'teacher' ;
    UPDATE auth.users SET is_super_admin = false WHERE id = p_user_id;
END;
$$ SECURITY DEFINER SET search_path = '';
