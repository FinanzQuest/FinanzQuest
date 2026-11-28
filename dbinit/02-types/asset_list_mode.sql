-- =============================================================================
-- users.asset_list_mode
-- Depends on: users schema (01-schema/schemas.sql)
-- -----------------------------------------------------------------------------
-- How a space reads its asset list (users.space_asset_list): 'allowlist' =
-- only the listed assets are tradable, 'blocklist' = all but the listed ones.
-- =============================================================================

CREATE TYPE users.asset_list_mode AS ENUM ('allowlist', 'blocklist');
