-- =============================================================================
-- users.can_manage_space(p_space_id)
-- Depends on: users.spaces, users.space_admins, users.special_roles,
--             auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- TRUE if the caller may manage the space: platform admins (special role
-- 'admin') every space, space admins (users.space_admins) their own spaces.
-- The public space is managed by platform admins only. FALSE for anon,
-- NULL and unknown ids.
-- One query without nested helper calls (it runs per row in RLS policies via
-- depots.can_manage_depot / users.can_view_learner); the admin check is
-- users.has_role('admin') inlined.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.can_manage_space(p_space_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM users.spaces s
       WHERE s.id = p_space_id
         AND (
           EXISTS (SELECT 1 FROM users.special_roles r
                   WHERE r.user_id = auth.uid() AND r.user_role = 'admin')
           OR (NOT s.is_public
               AND EXISTS (SELECT 1 FROM users.space_admins a
                           WHERE a.space_id = s.id AND a.user_id = auth.uid()))
         )
     );
$$;
