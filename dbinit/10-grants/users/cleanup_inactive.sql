-- =============================================================================
-- GRANTs targeting users.cleanup_inactive (procedure) — job only, no client access.
-- =============================================================================

REVOKE EXECUTE ON PROCEDURE users.cleanup_inactive(int, jsonb) FROM PUBLIC, anon, authenticated;
