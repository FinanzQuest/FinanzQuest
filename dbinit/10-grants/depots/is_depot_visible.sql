-- =============================================================================
-- GRANTs targeting depots.is_depot_visible (function)
-- -----------------------------------------------------------------------------
-- anon too: depot reads are open to anon (public space only).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.is_depot_visible(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.is_depot_visible(bigint) TO anon, authenticated;
