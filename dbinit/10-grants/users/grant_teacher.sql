-- =============================================================================
-- GRANTs targeting users.grant_teacher (function)
-- -----------------------------------------------------------------------------
-- Legacy admin RPC; the function checks the caller (platform admin or a
-- superuser session). No PUBLIC EXECUTE
-- (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.grant_teacher(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION users.grant_teacher(uuid) TO authenticated;
