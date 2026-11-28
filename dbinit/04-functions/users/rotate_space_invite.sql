-- =============================================================================
-- users.rotate_space_invite(p_space_id)
-- Depends on: users.spaces, users.space_invites, users.can_manage_space
-- -----------------------------------------------------------------------------
-- Replaces the invite code of a space (the old /join/<code> link stops
-- working) and returns the new one; creates the invite if the space has none
-- (e.g. spaces auto-created for former teachers). The enabled flag is kept.
-- 42501 for non-managers, 22023 for the public space and archived spaces.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.rotate_space_invite(p_space_id bigint)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_code text;
BEGIN
  IF NOT users.can_manage_space(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: not a manager of this space' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users.spaces s
                 WHERE s.id = p_space_id AND s.archived_at IS NULL AND NOT s.is_public) THEN
    RAISE EXCEPTION 'Für diesen Space gibt es keinen Einladungslink' USING ERRCODE = '22023';
  END IF;

  INSERT INTO users.space_invites AS i (space_id)
  VALUES (p_space_id)
  ON CONFLICT (space_id) DO UPDATE
    SET code = replace(gen_random_uuid()::text, '-', ''), rotated_at = now()
  RETURNING i.code INTO v_code;
  RETURN v_code;
END;
$$;
