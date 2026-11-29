-- =============================================================================
-- users.add_space_admin(p_space_id, p_user_id)
-- Depends on: users.spaces, users.space_admins, users.space_memberships,
--             users.has_space_owner_rights
-- -----------------------------------------------------------------------------
-- The owner (or a platform admin) makes a current member of the space a
-- co-admin (users.space_admins row, is_owner = false). Idempotent for users
-- who already are admins. 42501 for anyone else, 22023 for the public space
-- and archived spaces, P0002 if the user is not a member of that space.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.add_space_admin(p_space_id bigint, p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT users.has_space_owner_rights(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: only the owner can manage admins of this space' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users.spaces s
                 WHERE s.id = p_space_id AND s.archived_at IS NULL AND NOT s.is_public) THEN
    RAISE EXCEPTION 'In diesem Space können keine Admins verwaltet werden' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users.space_memberships m
                 WHERE m.space_id = p_space_id AND m.user_id = p_user_id) THEN
    RAISE EXCEPTION 'Kein Mitglied dieses Space' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO users.space_admins (space_id, user_id, is_owner)
  VALUES (p_space_id, p_user_id, false)
  ON CONFLICT (space_id, user_id) DO NOTHING;
END;
$$;
