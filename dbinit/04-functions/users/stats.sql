-- =============================================================================
-- users."stats"(p_space_id)
-- Depends on: users.has_role, users.can_manage_space, users.public_space_id,
--             users.is_superuser_session (04-functions/users/), auth.users,
--             users.special_roles, users.space_memberships, users.space_admins
-- -----------------------------------------------------------------------------
-- User counts (guests excluded) for one space, or with p_space_id NULL for the
-- whole platform (platform admins only). A space's users are its members (the
-- public space: everyone without a membership).
--   user_count    users in scope
--   teacher_count space admins of the space (NULL scope: of any non-public
--                 space); the global teacher role is retired
--   admin_count   platform admins in scope
--   student_count users in scope who are neither platform nor space admins
-- Managers of the space (users.can_manage_space) only, else 42501.
-- =============================================================================

CREATE OR REPLACE FUNCTION users."stats" (p_space_id bigint)
RETURNS TABLE(
    user_count bigint, teacher_count bigint, admin_count bigint, student_count bigint
) AS $$
DECLARE
    v_public bigint := users.public_space_id();
BEGIN
    IF NOT (users.is_superuser_session()
            OR (p_space_id IS NULL AND users.has_role('admin'))
            OR (p_space_id IS NOT NULL AND users.can_manage_space(p_space_id))) THEN
        RAISE EXCEPTION 'Unauthorized: you do not manage this space'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    WITH scope AS (
        SELECT au.id
        FROM auth.users au
        LEFT JOIN users.space_memberships m ON m.user_id = au.id
        WHERE NOT au.is_anonymous
          AND (p_space_id IS NULL OR COALESCE(m.space_id, v_public) = p_space_id)
    ), space_admin AS (
        SELECT DISTINCT a.user_id
        FROM users.space_admins a
        JOIN users.spaces s ON s.id = a.space_id
        WHERE NOT s.is_public
          AND (p_space_id IS NULL OR a.space_id = p_space_id)
    ), platform_admin AS (
        SELECT DISTINCT r.user_id FROM users.special_roles r WHERE r.user_role = 'admin'
    )
    SELECT
        (SELECT count(*) FROM scope),
        (SELECT count(*) FROM space_admin),
        (SELECT count(*) FROM scope sc WHERE sc.id IN (SELECT pa.user_id FROM platform_admin pa)),
        (SELECT count(*) FROM scope sc
         WHERE sc.id NOT IN (SELECT pa.user_id FROM platform_admin pa)
           AND sc.id NOT IN (SELECT sa.user_id FROM space_admin sa));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' STABLE;
