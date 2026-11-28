-- =============================================================================
-- users.space_members_overview(p_space_id)
-- Depends on: users.can_manage_space, users.public_space_id,
--             users.is_superuser_session, auth.users, users.space_memberships,
--             users.space_admins, depots.depots,
--             depots.current_values, users.learner_overview (06-views,
--             resolved at call time)
-- -----------------------------------------------------------------------------
-- Members table of the space dashboard: one row per non-guest user of the
-- space (members; the public space: everyone without a membership) with their
-- depots, today's total depot value (each depot fully counted for every
-- member) and tutorial progress. is_space_admin / is_owner flag admins of the
-- space who are also members. active_depot_id is the member's most recently
-- created depot; active_value / active_return (profit_from_start / cash_start,
-- the return the leaderboard shows) describe it and space_rank is its
-- DENSE_RANK by value among the non-admin members (as on the leaderboard;
-- NULL for admins and members without a depot). Managers of the space only
-- (users.can_manage_space), else 42501 (it exposes emails).
-- =============================================================================

CREATE OR REPLACE FUNCTION users.space_members_overview(p_space_id bigint)
RETURNS TABLE (
  user_id           uuid,
  email             text,
  user_name         text,
  joined_at         timestamptz,
  is_space_admin    boolean,
  is_owner          boolean,
  depot_ids         bigint[],
  total_value       numeric,
  xp_total          integer,
  lessons_completed bigint,
  last_active_day   date,
  active_depot_id   bigint,
  active_value      numeric,
  active_return     numeric,
  space_rank        bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  v_public bigint := users.public_space_id();
BEGIN
  IF NOT (users.can_manage_space(p_space_id) OR users.is_superuser_session()) THEN
    RAISE EXCEPTION 'Unauthorized: you do not manage this space' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH members AS (
    SELECT au.id, au.email, au.raw_user_meta_data, m.joined_at
    FROM auth.users au
    LEFT JOIN users.space_memberships m ON m.user_id = au.id
    WHERE NOT au.is_anonymous
      AND COALESCE(m.space_id, v_public) = p_space_id
  ), member_depots AS (
    SELECT mb.id AS user_id,
           array_agg(d.id ORDER BY d.id) AS depot_ids,
           sum(cv.value) AS total_value
    FROM members mb
    JOIN depots.depots d ON mb.id = ANY (d.users)
    JOIN depots.current_values cv ON cv.depot_id = d.id
    GROUP BY mb.id
  ), active AS (
    SELECT DISTINCT ON (mb.id)
           mb.id AS user_id, d.id AS depot_id, cv.value,
           cv.profit_from_start / NULLIF(d.cash_start, 0) AS ret
    FROM members mb
    JOIN depots.depots d ON mb.id = ANY (d.users)
    JOIN depots.current_values cv ON cv.depot_id = d.id
    ORDER BY mb.id, d.created DESC, d.id DESC
  ), ranked AS (
    SELECT a.user_id, DENSE_RANK() OVER (ORDER BY a.value DESC) AS rnk
    FROM active a
    WHERE NOT EXISTS (SELECT 1 FROM users.space_admins x
                      WHERE x.user_id = a.user_id AND x.space_id = p_space_id)
  )
  SELECT
    mb.id,
    mb.email::text,
    mb.raw_user_meta_data->>'name',
    mb.joined_at,
    sa.user_id IS NOT NULL,
    COALESCE(sa.is_owner, false),
    COALESCE(md.depot_ids, '{}'),
    COALESCE(md.total_value, 0),
    COALESCE(lo.xp_total, 0),
    COALESCE(lo.lessons_completed, 0),
    lo.last_active_day,
    ac.depot_id,
    ac.value,
    ac.ret,
    rk.rnk
  FROM members mb
  LEFT JOIN active ac ON ac.user_id = mb.id
  LEFT JOIN ranked rk ON rk.user_id = mb.id
  LEFT JOIN users.space_admins sa ON sa.user_id = mb.id AND sa.space_id = p_space_id
  LEFT JOIN member_depots md ON md.user_id = mb.id
  LEFT JOIN users.learner_overview lo ON lo.user_id = mb.id
  ORDER BY mb.email;
END;
$$;
