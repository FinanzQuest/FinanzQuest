-- =============================================================================
-- users.current_space_id()
-- Depends on: users.space_of, auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- The caller's space; the public space for anon and users without membership.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.current_space_id()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT users.space_of(auth.uid());
$$;
