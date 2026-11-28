-- =============================================================================
-- GRANTs targeting users.set_space_invite_enabled (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.set_space_invite_enabled(bigint, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.set_space_invite_enabled(bigint, boolean) TO authenticated;
