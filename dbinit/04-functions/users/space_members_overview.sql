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
-- space who are also members. Managers of the space only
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
  last_active_day   date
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
    lo.last_active_day
  FROM members mb
  LEFT JOIN users.space_admins sa ON sa.user_id = mb.id AND sa.space_id = p_space_id
  LEFT JOIN member_depots md ON md.user_id = mb.id
  LEFT JOIN users.learner_overview lo ON lo.user_id = mb.id
  ORDER BY mb.email;
END;
$$;
