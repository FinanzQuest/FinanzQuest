-- =============================================================================
-- GRANTs targeting users.transfer_space_owner (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.transfer_space_owner(bigint, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.transfer_space_owner(bigint, uuid) TO authenticated;
