-- =============================================================================
-- users.tutorial_class_lessons(p_space_id, p_user_id)
-- Depends on: users.can_manage_space, users.public_space_id,
--             users.is_superuser_session, users.space_memberships,
--             users.lesson_progress, users.tutorial_lessons
-- -----------------------------------------------------------------------------
-- Class detail view: one row per (learner, passed lesson) for the users of
-- one space (members; the public space: everyone without a membership), for
-- one learner of it or (p_user_id NULL) all of them. Managers of the space
-- only (users.can_manage_space), else 42501.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.tutorial_class_lessons(p_space_id bigint, p_user_id uuid DEFAULT NULL)
RETURNS TABLE (
  user_id            uuid,
  lesson_id          text,
  path_id            text,
  mastery            smallint,
  best_score         numeric,
  completions        integer,
  first_completed_at timestamptz,
  last_completed_at  timestamptz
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
  SELECT p.user_id, p.lesson_id, l.path_id, p.mastery, p.best_score, p.completions,
         p.first_completed_at, p.last_completed_at
  FROM users.lesson_progress p
  JOIN users.tutorial_lessons l ON l.id = p.lesson_id
  LEFT JOIN users.space_memberships m ON m.user_id = p.user_id
  WHERE COALESCE(m.space_id, v_public) = p_space_id
    AND (p_user_id IS NULL OR p.user_id = p_user_id)
  ORDER BY p.user_id, l.path_id, l.position;
END;
$$;
