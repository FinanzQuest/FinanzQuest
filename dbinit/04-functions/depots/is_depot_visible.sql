-- =============================================================================
-- depots.is_depot_visible(p_depot_id)
-- Depends on: depots.depots, users.current_space_id, users.can_manage_space,
--             auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- TRUE if the caller may see the depot: a member of it, the depot is in the
-- caller's space (anon: the public space), or the caller manages its space.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.is_depot_visible(p_depot_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE((
    SELECT (auth.uid() IS NOT NULL AND auth.uid() = ANY (d.users))
        OR d.space_id = users.current_space_id()
        OR users.can_manage_space(d.space_id)
    FROM depots.depots d
    WHERE d.id = p_depot_id
  ), false);
$$;
