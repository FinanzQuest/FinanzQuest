-- =============================================================================
-- GRANTs targeting users.tutorial_class_lessons (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself rejects non-managers of the
-- space (42501).
-- =============================================================================
REVOKE EXECUTE ON FUNCTION users.tutorial_class_lessons(bigint, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.tutorial_class_lessons(bigint, uuid) TO authenticated;
