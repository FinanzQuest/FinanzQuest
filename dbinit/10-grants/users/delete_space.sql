-- =============================================================================
-- GRANTs targeting users.delete_space (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.delete_space(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.delete_space(bigint) TO authenticated;
