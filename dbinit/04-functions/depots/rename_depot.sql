-- =============================================================================
-- depots.rename_depot(p_depot_id, p_name)
-- Depends on: depots.depots (CHECK depots_name_length), depots.can_manage_depot
-- -----------------------------------------------------------------------------
-- Any member may rename, and so may managers of the depot's space
-- (depots.can_manage_depot: space admins, platform admins). Name is trimmed,
-- 1-40 characters.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.rename_depot(p_depot_id bigint, p_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name text := btrim(COALESCE(p_name, ''));
BEGIN
  IF auth.uid() IS NULL OR NOT (
    EXISTS (SELECT 1 FROM depots.depots d WHERE d.id = p_depot_id AND auth.uid() = ANY(d.users))
    OR depots.can_manage_depot(p_depot_id)
  ) THEN
    RAISE EXCEPTION 'Unauthorized: not a member or manager of this depot' USING ERRCODE = '42501';
  END IF;

  IF char_length(v_name) NOT BETWEEN 1 AND 40 THEN
    RAISE EXCEPTION 'Der Name muss 1 bis 40 Zeichen lang sein' USING ERRCODE = '22023';
  END IF;

  UPDATE depots.depots SET name = v_name WHERE id = p_depot_id;
END;
$$;
