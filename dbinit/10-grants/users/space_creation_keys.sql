-- =============================================================================
-- GRANTs targeting users.space_creation_keys
-- -----------------------------------------------------------------------------
-- Read-only for logged-in clients (rows limited by RLS); writes only through
-- SECURITY DEFINER functions.
-- =============================================================================

REVOKE ALL ON users.space_creation_keys FROM PUBLIC, anon, authenticated;
GRANT SELECT ON users.space_creation_keys TO authenticated;
