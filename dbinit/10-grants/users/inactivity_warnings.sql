-- =============================================================================
-- GRANTs targeting users.inactivity_warnings — no client access at all.
-- =============================================================================

REVOKE ALL ON users.inactivity_warnings FROM PUBLIC, anon, authenticated;
