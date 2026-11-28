-- =============================================================================
-- depots.delete_own_depot(p_depot_id)
-- Depends on: depots.depots
-- -----------------------------------------------------------------------------
-- Caller must be a member. Sole member: the depot is deleted ('deleted').
-- Shared depot: the caller is removed from users ('left').
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.delete_own_depot(p_depot_id bigint)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_users uuid[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  SELECT d.users INTO v_users FROM depots.depots d WHERE d.id = p_depot_id FOR UPDATE;
  IF v_users IS NULL OR NOT (v_uid = ANY(v_users)) THEN
    RAISE EXCEPTION 'Unauthorized: not a member of this depot' USING ERRCODE = '42501';
  END IF;

  IF v_users <@ ARRAY[v_uid] THEN
    DELETE FROM depots.depots WHERE id = p_depot_id;
    RETURN 'deleted';
  END IF;

  UPDATE depots.depots SET users = array_remove(users, v_uid) WHERE id = p_depot_id;
  RETURN 'left';
END;
$$;
