-- =============================================================================
-- GRANTs targeting users.get_admin_overview (function)
-- -----------------------------------------------------------------------------
-- Read through users.admin_overview (function EXECUTE is checked as the
-- reader); rejects non-managers.
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.get_admin_overview() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION users.get_admin_overview() TO authenticated;
