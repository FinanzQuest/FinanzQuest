-- =============================================================================
-- users.archive_space(p_space_id)
-- Depends on: users.spaces, users.space_memberships, users.space_invites,
--             users.has_space_owner_rights, users.set_user_space,
--             users.public_space_id, depots.depots
-- -----------------------------------------------------------------------------
-- Soft-deletes a space: archived_at is set, the invite is disabled and every
-- member returns to the public space with their depots. Space admin rows stay
-- (the archived space remains visible to its managers). Idempotent.
-- Owner only (owner or platform admin; archiving moves all members to Public
-- and is not really undoable): co-admins get 42501. 22023 for the public space.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.archive_space(p_space_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_public bigint := users.public_space_id();
  v_user   uuid;
BEGIN
  IF NOT users.has_space_owner_rights(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: only the owner can move this space to the trash' USING ERRCODE = '42501';
  END IF;
  IF p_space_id = v_public THEN
    RAISE EXCEPTION 'Der öffentliche Space kann nicht archiviert werden' USING ERRCODE = '22023';
  END IF;

  UPDATE users.spaces SET archived_at = now() WHERE id = p_space_id AND archived_at IS NULL;
  UPDATE users.space_invites SET enabled = false WHERE space_id = p_space_id;

  FOR v_user IN SELECT m.user_id FROM users.space_memberships m WHERE m.space_id = p_space_id LOOP
    PERFORM users.set_user_space(v_user, v_public);
  END LOOP;
  -- depots of former members that someone else still shares (or that were
  -- left behind) never stay in an archived space
  UPDATE depots.depots SET space_id = v_public WHERE space_id = p_space_id;
END;
$$;
