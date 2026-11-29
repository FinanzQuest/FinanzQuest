-- =============================================================================
-- GRANTs targeting users.archive_space (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.archive_space(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.archive_space(bigint) TO authenticated;
