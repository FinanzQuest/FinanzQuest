-- =============================================================================
-- users.get_all_profiles()
-- Depends on: auth.users (auth schema, created by GoTrue),
--             users.space_memberships, users.space_admins, users.spaces,
--             users.public_space_id, users.current_space_id, users.has_role
-- Used by users.profile view (06-views/users/profile.sql)
-- -----------------------------------------------------------------------------
-- Profiles the caller may see: users of the caller's own space (anon: the
-- public space) and of every space the caller manages (platform admins:
-- everyone). The rule matches users.can_manage_space, written set-based so the
-- leaderboard does not call a function per user.
-- =============================================================================
CREATE OR REPLACE FUNCTION users.get_all_profiles()
RETURNS TABLE(user_id uuid, name text, created_at timestamptz) AS $$
DECLARE
    v_public bigint := users.public_space_id();
    v_own    bigint := users.current_space_id();
    v_all    boolean := users.has_role('admin');
BEGIN
    RETURN QUERY
    SELECT
        au.id AS user_id,
        au.raw_user_meta_data->>'name' AS name,
        au."created_at"
    FROM auth.users as au
    LEFT JOIN users.space_memberships m ON m.user_id = au.id
    WHERE v_all
       OR COALESCE(m.space_id, v_public) = v_own
       OR COALESCE(m.space_id, v_public) IN (
            SELECT a.space_id
            FROM users.space_admins a
            JOIN users.spaces s ON s.id = a.space_id
            WHERE a.user_id = auth.uid() AND NOT s.is_public
          );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' STABLE;
