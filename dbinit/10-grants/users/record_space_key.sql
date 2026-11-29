-- =============================================================================
-- GRANTs targeting users.record_space_key (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself checks the caller.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.record_space_key(uuid, timestamptz, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.record_space_key(uuid, timestamptz, text) TO authenticated;
