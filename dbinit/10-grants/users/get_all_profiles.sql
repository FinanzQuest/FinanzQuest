-- =============================================================================
-- GRANTs targeting users.get_all_profiles (function)
-- -----------------------------------------------------------------------------
-- Read through users.profile (function EXECUTE is checked as the reader).
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.get_all_profiles() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION users.get_all_profiles() TO authenticated;
