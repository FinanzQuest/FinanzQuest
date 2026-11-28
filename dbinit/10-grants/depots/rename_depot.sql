-- =============================================================================
-- GRANTs targeting depots.rename_depot (function)
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.rename_depot(bigint,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION depots.rename_depot(bigint,text) TO authenticated;
