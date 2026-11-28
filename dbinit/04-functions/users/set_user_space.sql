-- =============================================================================
-- users.set_user_space(p_user_id, p_space_id)
-- Depends on: users.space_memberships, users.public_space_id, depots.depots
-- -----------------------------------------------------------------------------
-- Moves a user into a space: upserts the membership (the public space = no
-- row, so it is deleted) and moves every depot the user is a member of along
-- (depots.depots.space_id). A depot shared with other users moves too.
-- Internal helper for join_space / leave_space / remove_space_member /
-- archive_space / create_space, which do the permission checks: no client
-- EXECUTE.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.set_user_space(p_user_id uuid, p_space_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_user_id IS NULL OR p_space_id IS NULL THEN
    RAISE EXCEPTION 'User and space required' USING ERRCODE = '22023';
  END IF;

  IF p_space_id = users.public_space_id() THEN
    DELETE FROM users.space_memberships WHERE user_id = p_user_id;
  ELSE
    INSERT INTO users.space_memberships (user_id, space_id)
    VALUES (p_user_id, p_space_id)
    ON CONFLICT (user_id) DO UPDATE
      SET space_id = EXCLUDED.space_id, joined_at = now()
      WHERE users.space_memberships.space_id IS DISTINCT FROM EXCLUDED.space_id;
  END IF;

  UPDATE depots.depots d
  SET space_id = p_space_id
  WHERE p_user_id = ANY (d.users)
    AND d.space_id IS DISTINCT FROM p_space_id;
END;
$$;
