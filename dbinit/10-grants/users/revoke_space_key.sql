-- =============================================================================
-- GRANTs targeting users.revoke_space_key (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.revoke_space_key(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.revoke_space_key(uuid) TO authenticated;
