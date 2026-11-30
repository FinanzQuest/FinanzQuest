-- =============================================================================
-- GRANTs targeting users.unarchive_space (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.unarchive_space(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.unarchive_space(bigint) TO authenticated;
