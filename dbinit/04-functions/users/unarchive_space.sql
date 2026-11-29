-- =============================================================================
-- users.unarchive_space(p_space_id)
-- Depends on: users.spaces, users.can_manage_space
-- -----------------------------------------------------------------------------
-- Restores an archived space from the trash: archived_at is cleared. Nothing
-- else comes back: former members stay in the public space (with their
-- depots) and must join again, and the invite stays as it is (archiving
-- disabled it; re-enable it with users.set_space_invite_enabled). Space admin
-- rows were kept by users.archive_space. Idempotent.
-- 42501 for non-managers, 22023 for the public space.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.unarchive_space(p_space_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT users.can_manage_space(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: not a manager of this space' USING ERRCODE = '42501';
  END IF;
  IF p_space_id = users.public_space_id() THEN
    RAISE EXCEPTION 'Der öffentliche Space kann nicht wiederhergestellt werden' USING ERRCODE = '22023';
  END IF;

  UPDATE users.spaces SET archived_at = NULL WHERE id = p_space_id AND archived_at IS NOT NULL;
END;
$$;
