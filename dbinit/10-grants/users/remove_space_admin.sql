-- =============================================================================
-- GRANTs targeting users.remove_space_admin (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.remove_space_admin(bigint, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.remove_space_admin(bigint, uuid) TO authenticated;
