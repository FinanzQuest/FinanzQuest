-- =============================================================================
-- GRANTs targeting users.space_invites
-- -----------------------------------------------------------------------------
-- Read-only for logged-in clients (rows limited by RLS); writes only through
-- SECURITY DEFINER functions.
-- =============================================================================

REVOKE ALL ON users.space_invites FROM PUBLIC, anon, authenticated;
GRANT SELECT ON users.space_invites TO authenticated;
