-- =============================================================================
-- users.set_space_asset_list(p_space_id, p_asset_ids)
-- Depends on: users.spaces, users.space_asset_list, api.assets,
--             users.can_manage_space
-- -----------------------------------------------------------------------------
-- Replaces the assets of a space's allow- or blocklist (the mode is a space
-- setting, users.update_space_settings). NULL / empty clears the list,
-- duplicates are ignored. 42501 for non-managers, 22023 for archived spaces
-- and unknown asset ids.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.set_space_asset_list(p_space_id bigint, p_asset_ids bigint[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT users.can_manage_space(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: not a manager of this space' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users.spaces s WHERE s.id = p_space_id AND s.archived_at IS NULL) THEN
    RAISE EXCEPTION 'Space ist archiviert' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(COALESCE(p_asset_ids, '{}')) AS x(id)
             WHERE x.id IS NULL OR NOT EXISTS (SELECT 1 FROM api.assets a WHERE a.id = x.id)) THEN
    RAISE EXCEPTION 'Unbekannte Anlage' USING ERRCODE = '22023';
  END IF;

  DELETE FROM users.space_asset_list l
  WHERE l.space_id = p_space_id
    AND NOT (l.asset_id = ANY (COALESCE(p_asset_ids, '{}')));
  INSERT INTO users.space_asset_list (space_id, asset_id)
  SELECT DISTINCT p_space_id, x.id FROM unnest(COALESCE(p_asset_ids, '{}')) AS x(id)
  ON CONFLICT DO NOTHING;
END;
$$;
