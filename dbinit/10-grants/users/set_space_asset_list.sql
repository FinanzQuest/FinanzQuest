-- =============================================================================
-- GRANTs targeting users.set_space_asset_list (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.set_space_asset_list(bigint, bigint[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.set_space_asset_list(bigint, bigint[]) TO authenticated;
