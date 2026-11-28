-- =============================================================================
-- GRANTs targeting users.tutorial_class_overview (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself rejects non-managers of the
-- space (42501).
-- =============================================================================
REVOKE EXECUTE ON FUNCTION users.tutorial_class_overview(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.tutorial_class_overview(bigint) TO authenticated;
