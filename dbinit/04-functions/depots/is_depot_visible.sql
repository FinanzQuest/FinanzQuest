-- =============================================================================
-- depots.is_depot_visible(p_depot_id)
-- Depends on: depots.depots, users.spaces, users.space_memberships,
--             users.space_admins, users.special_roles,
--             auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- TRUE if the caller may see the depot: a member of it, the depot is in the
-- caller's space (anon: the public space), or the caller manages its space.
-- users.current_space_id and users.can_manage_space inlined into one query: it
-- runs per row in the depots.depots RLS policy.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.is_depot_visible(p_depot_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM depots.depots d
    JOIN users.spaces s ON s.id = d.space_id
    WHERE d.id = p_depot_id
      AND (
        -- member of the depot
        (auth.uid() IS NOT NULL AND auth.uid() = ANY (d.users))
        -- the caller's space (users.current_space_id)
        OR d.space_id = COALESCE(
             (SELECT m.space_id FROM users.space_memberships m WHERE m.user_id = auth.uid()),
             (SELECT p.id FROM users.spaces p WHERE p.is_public))
        -- manager of the depot's space (users.can_manage_space)
        OR (auth.uid() IS NOT NULL AND (
              EXISTS (SELECT 1 FROM users.special_roles r
                      WHERE r.user_id = auth.uid() AND r.user_role = 'admin')
              OR (NOT s.is_public
                  AND EXISTS (SELECT 1 FROM users.space_admins a
                              WHERE a.space_id = s.id AND a.user_id = auth.uid()))))
      )
  );
$$;
