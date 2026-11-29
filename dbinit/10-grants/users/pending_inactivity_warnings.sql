-- =============================================================================
-- GRANTs targeting users.pending_inactivity_warnings — updater only.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.pending_inactivity_warnings() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION users.pending_inactivity_warnings() TO service_worker;
