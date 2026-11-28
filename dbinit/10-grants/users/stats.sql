-- =============================================================================
-- GRANTs targeting users."stats" (function)
-- -----------------------------------------------------------------------------
-- Callable by authenticated; the function itself rejects non-managers (42501).
-- =============================================================================
REVOKE EXECUTE ON FUNCTION users."stats"(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users."stats"(bigint) TO authenticated;
