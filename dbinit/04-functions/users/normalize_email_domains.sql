-- =============================================================================
-- users.normalize_email_domains(p_domains)
-- -----------------------------------------------------------------------------
-- Cleans a list of allowed email domains for users.spaces: trimmed,
-- lowercase, a leading '@' dropped, empty entries and duplicates removed,
-- sorted. NULL -> '{}' (any domain). The spaces_email_domains_valid CHECK
-- still validates the result.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.normalize_email_domains(p_domains text[])
RETURNS text[]
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT COALESCE(array_agg(DISTINCT x ORDER BY x), '{}')
  FROM (
    SELECT ltrim(lower(btrim(d)), '@') AS x
    FROM unnest(COALESCE(p_domains, '{}')) AS d
  ) t
  WHERE x IS NOT NULL AND x <> '';
$$;
