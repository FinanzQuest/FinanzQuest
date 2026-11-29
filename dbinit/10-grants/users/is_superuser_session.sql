-- =============================================================================
-- GRANTs targeting users.is_superuser_session (function)
-- -----------------------------------------------------------------------------
-- Only called from SECURITY DEFINER functions (which run as their owner), never
-- from RLS policies, views, column defaults or by clients: no client role gets
-- EXECUTE. No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.is_superuser_session() FROM PUBLIC;
