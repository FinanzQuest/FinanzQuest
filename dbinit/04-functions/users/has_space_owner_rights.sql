-- =============================================================================
-- users.has_space_owner_rights(p_space_id)
-- Depends on: users.spaces, users.space_admins, users.special_roles,
--             auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- TRUE if the caller may do owner-only things with the space (co-admins,
-- owner transfer, permanent deletion): platform admins (special role 'admin')
-- every space, the owner (users.space_admins.is_owner) their own non-public
-- space. Co-admins without is_owner: FALSE. FALSE for anon, NULL and unknown
-- ids.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.has_space_owner_rights(p_space_id bigint)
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
                           WHERE a.space_id = s.id AND a.user_id = auth.uid() AND a.is_owner))
         )
     );
$$;
