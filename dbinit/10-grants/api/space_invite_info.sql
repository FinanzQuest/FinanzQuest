-- =============================================================================
-- GRANTs targeting api.space_invite_info (function)
-- -----------------------------------------------------------------------------
-- The join page resolves an invite code before login: anon and authenticated.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION api.space_invite_info(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.space_invite_info(text) TO anon, authenticated;
