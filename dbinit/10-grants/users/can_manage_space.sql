-- =============================================================================
-- GRANTs targeting users.can_manage_space (function)
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.can_manage_space(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.can_manage_space(bigint) TO authenticated;
