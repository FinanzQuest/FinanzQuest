-- =============================================================================
-- users.leave_space()
-- Depends on: users.set_user_space, users.public_space_id,
--             auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- The caller leaves their space for the public space; their depots move
-- along. A no-op for users already in the public space. Space admin rows are
-- kept (managing a space does not require membership).
-- =============================================================================

CREATE OR REPLACE FUNCTION users.leave_space()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Nicht angemeldet' USING ERRCODE = '42501';
  END IF;
  PERFORM users.set_user_space(auth.uid(), users.public_space_id());
END;
$$;
