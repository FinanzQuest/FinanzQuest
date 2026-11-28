-- =============================================================================
-- GRANTs targeting users.rotate_space_invite (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.rotate_space_invite(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.rotate_space_invite(bigint) TO authenticated;
