-- =============================================================================
-- GRANTs targeting users.asset_allowed_in_space (function)
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.asset_allowed_in_space(bigint, bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.asset_allowed_in_space(bigint, bigint) TO authenticated;
