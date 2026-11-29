-- =============================================================================
-- GRANTs targeting depots.create_first_depot (function)
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.create_first_depot(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION depots.create_first_depot(text) TO authenticated;
