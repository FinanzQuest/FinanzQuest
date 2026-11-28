-- =============================================================================
-- users.my_space()
-- Depends on: users.spaces, users.space_asset_list, users.current_space_id,
--             users.can_manage_space
-- -----------------------------------------------------------------------------
-- The caller's space (the public space without membership) with its trading
-- rules: allowed asset types, list mode and the listed asset ids. is_admin =
-- the caller manages it (users.can_manage_space). Exactly one row.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.my_space()
RETURNS TABLE (
  id                  bigint,
  name                text,
  is_public           boolean,
  is_admin            boolean,
  allowed_asset_types AssetType[],
  asset_list_mode     users.asset_list_mode,
  asset_ids           bigint[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.id, s.name, s.is_public, users.can_manage_space(s.id),
         s.allowed_asset_types, s.asset_list_mode,
         ARRAY(SELECT l.asset_id FROM users.space_asset_list l
               WHERE l.space_id = s.id ORDER BY l.asset_id)
  FROM users.spaces s
  WHERE s.id = users.current_space_id();
$$;
