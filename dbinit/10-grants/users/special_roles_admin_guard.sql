-- =============================================================================
-- GRANTs targeting users.special_roles_admin_guard (trigger function)
-- Only ever invoked by the trigger on users.special_roles, never by clients.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.special_roles_admin_guard() FROM PUBLIC, anon, authenticated;
