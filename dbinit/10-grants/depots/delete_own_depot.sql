-- =============================================================================
-- GRANTs targeting depots.delete_own_depot (function)
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.delete_own_depot(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION depots.delete_own_depot(bigint) TO authenticated;
