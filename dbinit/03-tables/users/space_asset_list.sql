-- =============================================================================
-- users.space_asset_list
-- Depends on: users.spaces, api.assets
-- -----------------------------------------------------------------------------
-- The assets of a space's allow- or blocklist (users.spaces.asset_list_mode).
-- Written only by SECURITY DEFINER functions.
-- =============================================================================

CREATE TABLE IF NOT EXISTS users.space_asset_list (
  space_id bigint NOT NULL REFERENCES users.spaces (id) ON DELETE CASCADE,
  asset_id bigint NOT NULL REFERENCES api.assets (id) ON DELETE CASCADE,
  PRIMARY KEY (space_id, asset_id)
);
