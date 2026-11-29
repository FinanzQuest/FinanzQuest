-- =============================================================================
-- GRANTs targeting users.grant_role (function)
-- -----------------------------------------------------------------------------
-- Invoker; the special_roles RLS limits it to platform admins.
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.grant_role(uuid, users.special_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION users.grant_role(uuid, users.special_role) TO authenticated;
