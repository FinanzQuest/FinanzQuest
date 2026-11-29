-- =============================================================================
-- GRANTs targeting users.remove_space_member (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.remove_space_member(bigint, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.remove_space_member(bigint, uuid) TO authenticated;
