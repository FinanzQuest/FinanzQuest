-- =============================================================================
-- GRANTs targeting users.has_space_owner_rights (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated (owner-only UI); reveals only the caller's own rights.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.has_space_owner_rights(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.has_space_owner_rights(bigint) TO authenticated;
