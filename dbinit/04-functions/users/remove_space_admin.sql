-- =============================================================================
-- users.remove_space_admin(p_space_id, p_user_id)
-- Depends on: users.spaces, users.space_admins, users.has_space_owner_rights
-- -----------------------------------------------------------------------------
-- The owner (or a platform admin) removes a co-admin. The owner cannot be
-- removed (transfer ownership first). Membership is untouched.
-- 42501 for anyone else, 22023 for the owner, the public space and archived
-- spaces, P0002 if the user is not an admin of that space.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.remove_space_admin(p_space_id bigint, p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_is_owner boolean;
BEGIN
  IF NOT users.has_space_owner_rights(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: only the owner can manage admins of this space' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users.spaces s
                 WHERE s.id = p_space_id AND s.archived_at IS NULL AND NOT s.is_public) THEN
    RAISE EXCEPTION 'In diesem Space können keine Admins verwaltet werden' USING ERRCODE = '22023';
  END IF;

  SELECT a.is_owner INTO v_is_owner FROM users.space_admins a
  WHERE a.space_id = p_space_id AND a.user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kein Admin dieses Space' USING ERRCODE = 'P0002';
  END IF;
  IF v_is_owner THEN
    RAISE EXCEPTION 'Der Besitzer kann nicht entfernt werden (Besitz zuerst übertragen)' USING ERRCODE = '22023';
  END IF;

  DELETE FROM users.space_admins WHERE space_id = p_space_id AND user_id = p_user_id;
END;
$$;
