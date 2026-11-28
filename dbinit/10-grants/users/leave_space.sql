-- =============================================================================
-- GRANTs targeting users.leave_space (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.leave_space() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.leave_space() TO authenticated;
