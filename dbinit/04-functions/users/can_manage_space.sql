-- =============================================================================
-- users.can_manage_space(p_space_id)
-- Depends on: users.spaces, users.space_admins, users.has_role,
--             auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- TRUE if the caller may manage the space: platform admins (special role
-- 'admin') every space, space admins (users.space_admins) their own spaces.
-- The public space is managed by platform admins only. FALSE for anon,
-- NULL and unknown ids.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.can_manage_space(p_space_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (SELECT 1 FROM users.spaces s WHERE s.id = p_space_id)
     AND (
       users.has_role('admin')
       OR EXISTS (
         SELECT 1
         FROM users.space_admins a
         JOIN users.spaces s ON s.id = a.space_id
         WHERE a.space_id = p_space_id
           AND a.user_id = auth.uid()
           AND NOT s.is_public
       )
     );
$$;
