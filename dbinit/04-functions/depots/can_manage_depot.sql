-- =============================================================================
-- depots.can_manage_depot(p_depot_id)
-- Depends on: depots.depots, users.can_manage_space
-- -----------------------------------------------------------------------------
-- TRUE if the caller manages the depot's space (platform admin, or space
-- admin of a non-public space). FALSE for unknown depots.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.can_manage_depot(p_depot_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    (SELECT users.can_manage_space(d.space_id) FROM depots.depots d WHERE d.id = p_depot_id),
    false
  );
$$;
