-- =============================================================================
-- users.transfer_space_owner(p_space_id, p_user_id)
-- Depends on: users.spaces, users.space_admins, users.has_space_owner_rights
-- -----------------------------------------------------------------------------
-- The owner (or a platform admin) hands ownership (space_admins.is_owner) to
-- an existing co-admin. The previous owner stays a co-admin. Exactly one
-- owner afterwards. Transferring to the current owner is a no-op.
-- 42501 for anyone else, 22023 for the public space and archived spaces,
-- P0002 if the user is not an admin of that space.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.transfer_space_owner(p_space_id bigint, p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT users.has_space_owner_rights(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: only the owner can transfer this space' USING ERRCODE = '42501';
  END IF;
  -- lock the space row: concurrent transfers of the same space run one by one
  PERFORM 1 FROM users.spaces s
  WHERE s.id = p_space_id AND s.archived_at IS NULL AND NOT s.is_public
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'In diesem Space können keine Admins verwaltet werden' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users.space_admins a
                 WHERE a.space_id = p_space_id AND a.user_id = p_user_id) THEN
    RAISE EXCEPTION 'Neuer Besitzer muss bereits Admin dieses Space sein' USING ERRCODE = 'P0002';
  END IF;

  UPDATE users.space_admins
  SET is_owner = (user_id = p_user_id)
  WHERE space_id = p_space_id
    AND is_owner IS DISTINCT FROM (user_id = p_user_id);
END;
$$;
