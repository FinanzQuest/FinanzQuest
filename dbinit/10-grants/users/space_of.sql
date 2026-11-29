-- =============================================================================
-- GRANTs targeting users.space_of (function)
-- -----------------------------------------------------------------------------
-- Internal helper (takes any user id): no client EXECUTE.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.space_of(uuid) FROM PUBLIC, anon, authenticated;
