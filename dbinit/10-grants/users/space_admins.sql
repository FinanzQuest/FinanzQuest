-- =============================================================================
-- GRANTs targeting users.space_admins
-- -----------------------------------------------------------------------------
-- Read-only for logged-in clients (rows limited by RLS); writes only through
-- SECURITY DEFINER functions.
-- =============================================================================

REVOKE ALL ON users.space_admins FROM PUBLIC, anon, authenticated;
GRANT SELECT ON users.space_admins TO authenticated;
