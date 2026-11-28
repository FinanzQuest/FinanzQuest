-- =============================================================================
-- GRANTs targeting users.on_auth_user_deleted (trigger function)
-- Only ever invoked by the trigger on auth.users, never by clients.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.on_auth_user_deleted() FROM PUBLIC, anon, authenticated;
