-- =============================================================================
-- GRANTs targeting users.space_members_overview (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself rejects non-managers (42501).
-- =============================================================================
REVOKE EXECUTE ON FUNCTION users.space_members_overview(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.space_members_overview(bigint) TO authenticated;
