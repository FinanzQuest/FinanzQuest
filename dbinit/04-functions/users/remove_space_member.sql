-- =============================================================================
-- users.remove_space_member(p_space_id, p_user_id)
-- Depends on: users.space_memberships, users.can_manage_space,
--             users.set_user_space, users.public_space_id
-- -----------------------------------------------------------------------------
-- A manager of the space (users.can_manage_space) moves a member back to the
-- public space, with their depots. 42501 for non-managers, P0002 if the user
-- is not a member of that space.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.remove_space_member(p_space_id bigint, p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT users.can_manage_space(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: not a manager of this space' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users.space_memberships m
                 WHERE m.space_id = p_space_id AND m.user_id = p_user_id) THEN
    RAISE EXCEPTION 'Kein Mitglied dieses Space' USING ERRCODE = 'P0002';
  END IF;
  PERFORM users.set_user_space(p_user_id, users.public_space_id());
END;
$$;
