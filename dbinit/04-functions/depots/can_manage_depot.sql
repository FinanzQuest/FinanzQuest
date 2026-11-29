-- =============================================================================
-- depots.can_manage_depot(p_depot_id)
-- Depends on: depots.depots, users.spaces, users.space_admins,
--             users.special_roles, auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- TRUE if the caller manages the depot's space (platform admin, or space
-- admin of a non-public space). FALSE for unknown depots.
-- Same rule as users.can_manage_space, inlined into one query: it runs per
-- row in the RLS policies of the depot child tables, and nested helper calls
-- cost ~8x more there.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.can_manage_depot(p_depot_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM depots.depots d
       JOIN users.spaces s ON s.id = d.space_id
       WHERE d.id = p_depot_id
         AND (
           EXISTS (SELECT 1 FROM users.special_roles r
                   WHERE r.user_id = auth.uid() AND r.user_role = 'admin')
           OR (NOT s.is_public
               AND EXISTS (SELECT 1 FROM users.space_admins a
                           WHERE a.space_id = s.id AND a.user_id = auth.uid()))
         )
     );
$$;
