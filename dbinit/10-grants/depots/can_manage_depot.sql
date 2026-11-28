-- =============================================================================
-- GRANTs targeting depots.can_manage_depot (function)
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.can_manage_depot(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION depots.can_manage_depot(bigint) TO authenticated;
