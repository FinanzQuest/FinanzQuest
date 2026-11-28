-- =============================================================================
-- GRANTs targeting users.current_space_id (function)
-- -----------------------------------------------------------------------------
-- anon has no USAGE on schema users; for anon it is evaluated inside definer
-- functions / views (e.g. depots.is_depot_visible) and yields the public space.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.current_space_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.current_space_id() TO authenticated;
