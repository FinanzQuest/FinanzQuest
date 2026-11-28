-- =============================================================================
-- users.public_space_id()
-- Depends on: users.spaces
-- -----------------------------------------------------------------------------
-- Id of the public space (the default for everyone without a membership).
-- Also the column default of depots.depots.space_id, so it comes before that
-- table in the manifest.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.public_space_id()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.id FROM users.spaces s WHERE s.is_public;
$$;
