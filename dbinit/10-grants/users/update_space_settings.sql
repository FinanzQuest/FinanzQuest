-- =============================================================================
-- GRANTs targeting users.update_space_settings (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.update_space_settings(bigint, text, text[], AssetType[], users.asset_list_mode, bigint[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.update_space_settings(bigint, text, text[], AssetType[], users.asset_list_mode, bigint[]) TO authenticated;
