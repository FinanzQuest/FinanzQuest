-- =============================================================================
-- users.get_admin_overview()
-- Depends on: users.has_role, users.can_manage_space, users.public_space_id,
--             users.is_superuser_session (04-functions/users/),
--             auth.users, users.special_roles, users.space_memberships,
--             users.space_admins, depots.depots, depots.holdings,
--             depots.transactions
-- Used by users.admin_overview view (06-views/users/admin_overview.sql)
-- -----------------------------------------------------------------------------
-- Admin user table (non-guests): the users of every space the caller manages
-- (platform admins: everyone). Callers who manage no space get 42501.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.get_admin_overview()
RETURNS TABLE(
    id uuid,
    email text,
    created_at timestamptz,
    meta_data jsonb,
    user_name text,
    banned_until timestamptz,
    user_roles users.special_role[],
    role_granted_at timestamptz[],
    depot_count bigint,
    position_count bigint,
    transaction_count bigint
) AS $$
DECLARE
    v_all    boolean := users.has_role('admin') OR users.is_superuser_session();
    v_public bigint  := users.public_space_id();
BEGIN
    IF NOT (v_all OR EXISTS (SELECT 1 FROM users.space_admins a
                             WHERE a.user_id = auth.uid()
                               AND users.can_manage_space(a.space_id))) THEN
        RAISE EXCEPTION 'Unauthorized: Admin or space admin required'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        au.id as user_id,
        au.email::text,
        au.created_at,
        au.raw_user_meta_data,
        au.raw_user_meta_data->>'name' AS user_name,
        au.banned_until,
        roles.user_roles,
        roles.role_granted_at,
        COUNT(DISTINCT d.id) AS depot_count,
        -- FILTER: without holdings the LEFT JOIN yields (NULL, NULL), a row
        -- value that is not NULL itself and would count as one position
        COUNT(DISTINCT (p.depot_id, p.asset_id)) FILTER (WHERE p.depot_id IS NOT NULL) AS position_count,
        COUNT(DISTINCT t.id) AS transaction_count
    FROM auth.users AS au
    LEFT JOIN users.space_memberships AS m ON m.user_id = au.id
    LEFT JOIN LATERAL (
        SELECT
            array_agg(us.user_role ORDER BY us.granted_at) AS user_roles,
            array_agg(us.granted_at ORDER BY us.granted_at) AS role_granted_at
        FROM users.special_roles AS us
        WHERE us.user_id = au.id
    ) roles ON true
    LEFT JOIN depots.depots AS d ON au.id = ANY(d.users)
    LEFT JOIN depots.holdings AS p
        ON d.id = p.depot_id AND p.asset_id IS NOT NULL AND p.amount > 0
    LEFT JOIN depots.transactions AS t ON d.id = t.depot_id
    WHERE NOT au.is_anonymous
      AND (v_all OR users.can_manage_space(COALESCE(m.space_id, v_public)))
    GROUP BY au.id, au.email, au.created_at, au.raw_user_meta_data, roles.user_roles, roles.role_granted_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' STABLE;
