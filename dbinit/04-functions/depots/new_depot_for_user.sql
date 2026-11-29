-- =============================================================================
-- depots.new_depot_for_user(p_user_id)
-- Depends on: depots.depots, users.can_manage_space, users.is_guest,
--             users.is_superuser_session, users.space_of
-- -----------------------------------------------------------------------------
-- Creates a depot with the standard starting cash. Clients cannot insert into
-- depots.depots directly (they could pick their own cash_start); a user may
-- create a depot for themselves, managers of the user's space (platform
-- admins: any space) for the user.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.new_depot_for_user(p_user_id uuid, p_name text DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_depot_id bigint;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User id required' USING ERRCODE = '22023';
  END IF;
  IF NOT (p_user_id = auth.uid()
          OR users.can_manage_space(users.space_of(p_user_id))
          OR users.is_superuser_session()) THEN
    RAISE EXCEPTION 'Unauthorized: can only create a depot for yourself' USING ERRCODE = '42501';
  END IF;

  -- guests (anonymous users) get exactly one depot
  -- serialise per user so two concurrent calls cannot both pass the check
  PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text));
  IF users.is_guest(p_user_id)
     AND EXISTS (SELECT 1 FROM depots.depots d WHERE p_user_id = ANY(d.users)) THEN
    RAISE EXCEPTION 'Gäste können nur ein Depot haben' USING ERRCODE = '42501';
  END IF;

  -- empty / missing name -> random friendly name (column default)
  -- the depot lives in its owner's space
  INSERT INTO depots.depots (created, cash, cash_start, users, name, space_id)
  VALUES (NOW(), 50000, 50000, ARRAY[p_user_id],
          COALESCE(NULLIF(btrim(p_name), ''), depots.random_depot_name()),
          users.space_of(p_user_id))
  RETURNING id INTO v_depot_id;

  RETURN v_depot_id;
END;
$$;
