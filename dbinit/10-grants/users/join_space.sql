-- =============================================================================
-- GRANTs targeting users.join_space (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.join_space(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.join_space(text) TO authenticated;
