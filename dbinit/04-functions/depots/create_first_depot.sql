-- =============================================================================
-- depots.create_first_depot(p_name)
-- Depends on: depots.depots, depots.new_depot_for_user
-- -----------------------------------------------------------------------------
-- Creates the caller's first depot, idempotently: if the user already has a
-- depot, returns the oldest one instead of creating another. Two tabs or a
-- retry racing through the "no depot yet" check would otherwise both create a
-- "first" depot (users may own several depots later, so there is no unique
-- constraint); a per-user advisory lock serialises them. Creation itself is
-- depots.new_depot_for_user (starting cash, name, space).
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.create_first_depot(p_name text DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_depot_id bigint;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: sign in first' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  SELECT d.id INTO v_depot_id
  FROM depots.depots d
  WHERE v_user_id = ANY(d.users)
  ORDER BY d.id
  LIMIT 1;

  IF v_depot_id IS NULL THEN
    v_depot_id := depots.new_depot_for_user(v_user_id, p_name);
  END IF;

  RETURN v_depot_id;
END;
$$;
