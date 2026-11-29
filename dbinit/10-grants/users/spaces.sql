-- =============================================================================
-- GRANTs targeting users.spaces
-- -----------------------------------------------------------------------------
-- Read-only for logged-in clients (rows limited by RLS); writes only through
-- SECURITY DEFINER functions.
-- =============================================================================

REVOKE ALL ON users.spaces FROM PUBLIC, anon, authenticated;
GRANT SELECT ON users.spaces TO authenticated;
