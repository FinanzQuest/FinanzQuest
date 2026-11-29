-- =============================================================================
-- users.can_view_learner(p_user_id)
-- Depends on: users.special_roles, users.space_admins, users.spaces,
--             users.space_memberships,
--             auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- TRUE if the caller may read p_user_id's tutorial progress: the learner
-- themselves, or a manager of the learner's space (platform admins: every
-- space; space admins: their own non-public spaces, so learners without a
-- membership are visible to platform admins only). Every SELECT policy on
-- lesson_progress, lesson_attempts and learner_stats (and the managers' policy
-- on special_roles) goes through this function, per row, so the rule of
-- users.can_manage_space(users.space_of(p_user_id)) is inlined.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.can_view_learner(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
     AND (
       p_user_id = auth.uid()
       OR EXISTS (SELECT 1 FROM users.special_roles r
                  WHERE r.user_id = auth.uid() AND r.user_role = 'admin')
       OR EXISTS (
         SELECT 1
         FROM users.space_memberships m
         JOIN users.space_admins a ON a.space_id = m.space_id AND a.user_id = auth.uid()
         JOIN users.spaces s ON s.id = m.space_id AND NOT s.is_public
         WHERE m.user_id = p_user_id
       )
     );
$$;
