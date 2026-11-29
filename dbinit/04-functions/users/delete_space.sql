-- =============================================================================
-- users.delete_space(p_space_id)
-- Depends on: users.spaces, users.has_space_owner_rights,
--             users.public_space_id, depots.depots
-- -----------------------------------------------------------------------------
-- Permanently deletes an archived space (empties it from the trash). Only the
-- owner or a platform admin; never the public space; the space must be
-- archived first (users.archive_space already moved members and depots to
-- the public space). Cascades: space_memberships, space_admins,
-- space_invites, space_asset_list; space_creation_keys.space_id is SET NULL
-- (the key ledger stays). depots.depots.space_id has no cascade on purpose:
-- any depot still pointing at the space is moved to the public space first.
-- 42501 for anyone else, 22023 for the public space or a space that is not
-- archived, P0002 for unknown ids.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.delete_space(p_space_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_space users.spaces%ROWTYPE;
BEGIN
  IF NOT users.has_space_owner_rights(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: only the owner can delete this space' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_space FROM users.spaces s WHERE s.id = p_space_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Space nicht gefunden' USING ERRCODE = 'P0002';
  END IF;
  IF v_space.is_public THEN
    RAISE EXCEPTION 'Der öffentliche Space kann nicht gelöscht werden' USING ERRCODE = '22023';
  END IF;
  IF v_space.archived_at IS NULL THEN
    RAISE EXCEPTION 'Nur archivierte Spaces können endgültig gelöscht werden' USING ERRCODE = '22023';
  END IF;

  UPDATE depots.depots SET space_id = users.public_space_id() WHERE space_id = p_space_id;
  DELETE FROM users.spaces WHERE id = p_space_id;
END;
$$;
