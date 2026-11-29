-- =============================================================================
-- GRANTs targeting users.set_user_space (function)
-- -----------------------------------------------------------------------------
-- Internal helper (moves any user and their depots): no client EXECUTE.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.set_user_space(uuid, bigint) FROM PUBLIC, anon, authenticated;
