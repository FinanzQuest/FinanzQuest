-- =============================================================================
-- GRANTs targeting users.create_space (function)
-- -----------------------------------------------------------------------------
-- service_role only (the Next server action's service client, after it
-- verified the setup key's signature). Never callable by clients directly.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.create_space(uuid, timestamptz, uuid, text, text[], AssetType[], users.asset_list_mode, bigint[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION users.create_space(uuid, timestamptz, uuid, text, text[], AssetType[], users.asset_list_mode, bigint[]) TO service_role;
