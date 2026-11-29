-- =============================================================================
-- GRANTs targeting users.mark_inactivity_warned — updater only.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.mark_inactivity_warned(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION users.mark_inactivity_warned(uuid) TO service_worker;
