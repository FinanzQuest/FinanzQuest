-- =============================================================================
-- GRANTs targeting users.normalize_email_domains (function)
-- -----------------------------------------------------------------------------
-- Internal helper of the space functions: no client EXECUTE.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.normalize_email_domains(text[]) FROM PUBLIC, anon, authenticated;
