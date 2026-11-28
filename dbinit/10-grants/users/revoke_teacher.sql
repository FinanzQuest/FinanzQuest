-- =============================================================================
-- GRANTs targeting users.revoke_teacher (function)
-- -----------------------------------------------------------------------------
-- Legacy admin RPC; the function checks the caller.
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.revoke_teacher(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION users.revoke_teacher(uuid) TO authenticated;
