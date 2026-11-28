-- =============================================================================
-- GRANTs targeting users.my_space (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.my_space() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.my_space() TO authenticated;
