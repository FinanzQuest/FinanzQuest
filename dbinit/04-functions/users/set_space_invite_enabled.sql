-- =============================================================================
-- users.set_space_invite_enabled(p_space_id, p_enabled)
-- Depends on: users.spaces, users.space_invites, users.can_manage_space
-- -----------------------------------------------------------------------------
-- Pauses (false) or reopens (true) joining via the space's invite link; the
-- code stays the same (users.rotate_space_invite replaces it). Creates the
-- invite if the space has none. 42501 for non-managers, 22023 for NULL, the
-- public space and archived spaces.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.set_space_invite_enabled(p_space_id bigint, p_enabled boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT users.can_manage_space(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: not a manager of this space' USING ERRCODE = '42501';
  END IF;
  IF p_enabled IS NULL THEN
    RAISE EXCEPTION 'Enabled flag required' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users.spaces s
                 WHERE s.id = p_space_id AND s.archived_at IS NULL AND NOT s.is_public) THEN
    RAISE EXCEPTION 'Für diesen Space gibt es keinen Einladungslink' USING ERRCODE = '22023';
  END IF;

  INSERT INTO users.space_invites AS i (space_id, enabled)
  VALUES (p_space_id, p_enabled)
  ON CONFLICT (space_id) DO UPDATE SET enabled = EXCLUDED.enabled;
END;
$$;
