-- =============================================================================
-- users.update_space_settings(p_space_id, p_name, p_domains, p_asset_types,
--                             p_list_mode, p_asset_ids)
-- Depends on: users.spaces, users.can_manage_space,
--             users.normalize_email_domains, users.set_space_asset_list
-- -----------------------------------------------------------------------------
-- Managers (users.can_manage_space; public space: platform admins) change a
-- space's name, allowed email domains (normalized; empty = any), tradable
-- asset types and list mode. Every argument but p_asset_ids is required (the
-- full settings, as the wizard slides send them). p_asset_ids replaces the
-- allow-/blocklist in the same transaction (users.set_space_asset_list; NULL =
-- list unchanged, empty array = clear). Changing the domains does not remove
-- existing members. 42501 for non-managers, 22023 for archived spaces or
-- invalid values (the table CHECKs: 23514).
-- =============================================================================

CREATE OR REPLACE FUNCTION users.update_space_settings(
  p_space_id    bigint,
  p_name        text,
  p_domains     text[],
  p_asset_types AssetType[],
  p_list_mode   users.asset_list_mode,
  p_asset_ids   bigint[] DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT users.can_manage_space(p_space_id) THEN
    RAISE EXCEPTION 'Unauthorized: not a manager of this space' USING ERRCODE = '42501';
  END IF;
  IF p_name IS NULL OR p_asset_types IS NULL OR p_list_mode IS NULL
     OR array_position(p_asset_types, NULL) IS NOT NULL THEN
    RAISE EXCEPTION 'Name, asset types and list mode required' USING ERRCODE = '22023';
  END IF;

  UPDATE users.spaces s
  SET name                  = btrim(p_name),
      allowed_email_domains = users.normalize_email_domains(p_domains),
      allowed_asset_types   = ARRAY(SELECT DISTINCT t FROM unnest(p_asset_types) AS t ORDER BY t),
      asset_list_mode       = p_list_mode
  WHERE s.id = p_space_id AND s.archived_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Space ist archiviert' USING ERRCODE = '22023';
  END IF;
  IF p_asset_ids IS NOT NULL THEN
    PERFORM users.set_space_asset_list(p_space_id, p_asset_ids);
  END IF;
END;
$$;
