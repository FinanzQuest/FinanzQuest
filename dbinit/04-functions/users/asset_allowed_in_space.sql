-- =============================================================================
-- users.asset_allowed_in_space(p_space_id, p_asset_id)
-- Depends on: users.spaces, users.space_asset_list, api.assets
-- -----------------------------------------------------------------------------
-- TRUE if members of the space may trade the asset: its type is in
-- allowed_asset_types and the asset list allows it ('allowlist': listed,
-- 'blocklist': not listed). FALSE for unknown spaces or assets.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.asset_allowed_in_space(p_space_id bigint, p_asset_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE((
    SELECT a.asset_type = ANY (s.allowed_asset_types)
       AND CASE s.asset_list_mode
             WHEN 'allowlist' THEN l.asset_id IS NOT NULL
             ELSE l.asset_id IS NULL
           END
    FROM users.spaces s
    JOIN api.assets a ON a.id = p_asset_id
    LEFT JOIN users.space_asset_list l ON l.space_id = s.id AND l.asset_id = a.id
    WHERE s.id = p_space_id
  ), false);
$$;
