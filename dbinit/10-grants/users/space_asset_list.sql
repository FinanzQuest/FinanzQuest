-- =============================================================================
-- GRANTs targeting users.space_asset_list
-- -----------------------------------------------------------------------------
-- Read-only for logged-in clients (rows limited by RLS); writes only through
-- SECURITY DEFINER functions.
-- =============================================================================

REVOKE ALL ON users.space_asset_list FROM PUBLIC, anon, authenticated;
GRANT SELECT ON users.space_asset_list TO authenticated;
