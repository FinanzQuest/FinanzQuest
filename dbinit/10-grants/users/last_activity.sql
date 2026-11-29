-- =============================================================================
-- GRANTs targeting users.last_activity — internal helper, no client access.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.last_activity(uuid) FROM PUBLIC, anon, authenticated;
