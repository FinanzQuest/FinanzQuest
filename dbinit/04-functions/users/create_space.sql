-- =============================================================================
-- users.create_space(p_key_id, p_key_expires_at, p_creator, p_name, p_domains,
--                    p_asset_types, p_list_mode, p_asset_ids)
-- Depends on: users.spaces, users.space_admins, users.space_invites,
--             users.space_asset_list, users.space_creation_keys, api.assets,
--             users.normalize_email_domains, users.set_user_space, auth.users
-- -----------------------------------------------------------------------------
-- Creates a space from a redeemed setup key, in one transaction:
--   1. creator exists, is not a guest (anonymous) and has a confirmed email,
--      else 42501
--   2. inserts the space, the creator as owner (space admin), the invite and
--      the asset list (unknown asset ids: 22023)
--   3. redeems the key atomically: single use, not revoked, not expired, else
--      42501 and everything rolls back
--   4. moves the creator (membership + depots) into the new space
-- Returns the space id and invite code.
--
-- Called only by the Next server action through the service-role client
-- (role service_role): it verifies the key's HMAC signature and passes its
-- kid + exp, and takes p_creator from the user's own session (getUser()),
-- never from form input. No EXECUTE for PUBLIC / anon / authenticated.
--
-- Unrecorded keys: the signature is the trust anchor, so a validly signed kid
-- without a ledger row (users.record_space_key) is redeemed by inserting it
-- (expires_at from the token). Revoking such a kid first inserts a revoked
-- row (users.revoke_space_key), so revocation still holds.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.create_space(
  p_key_id         uuid,
  p_key_expires_at timestamptz,
  p_creator        uuid,
  p_name           text,
  p_domains        text[],
  p_asset_types    AssetType[],
  p_list_mode      users.asset_list_mode,
  p_asset_ids      bigint[]
) RETURNS TABLE (space_id bigint, invite_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_space_id bigint;
  v_code     text;
  v_redeemed uuid;
BEGIN
  IF p_key_id IS NULL OR p_creator IS NULL OR p_name IS NULL
     OR p_asset_types IS NULL OR p_list_mode IS NULL
     OR array_position(p_asset_types, NULL) IS NOT NULL THEN
    RAISE EXCEPTION 'Key, creator, name, asset types and list mode required' USING ERRCODE = '22023';
  END IF;
  IF p_key_expires_at IS NOT NULL AND p_key_expires_at <= now() THEN
    RAISE EXCEPTION 'Schlüssel abgelaufen' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.users u
                 WHERE u.id = p_creator AND NOT u.is_anonymous AND u.email_confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Ersteller muss ein registriertes Konto mit bestätigter E-Mail-Adresse haben' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(COALESCE(p_asset_ids, '{}')) AS x(id)
             WHERE x.id IS NULL OR NOT EXISTS (SELECT 1 FROM api.assets a WHERE a.id = x.id)) THEN
    RAISE EXCEPTION 'Unbekannte Anlage' USING ERRCODE = '22023';
  END IF;

  INSERT INTO users.spaces AS s (name, allowed_email_domains, allowed_asset_types, asset_list_mode, created_by)
  VALUES (btrim(p_name),
          users.normalize_email_domains(p_domains),
          ARRAY(SELECT DISTINCT t FROM unnest(p_asset_types) AS t ORDER BY t),
          p_list_mode,
          p_creator)
  RETURNING s.id INTO v_space_id;

  INSERT INTO users.space_admins (space_id, user_id, is_owner) VALUES (v_space_id, p_creator, true);
  INSERT INTO users.space_invites AS i (space_id) VALUES (v_space_id) RETURNING i.code INTO v_code;
  INSERT INTO users.space_asset_list (space_id, asset_id)
  SELECT DISTINCT v_space_id, x.id FROM unnest(COALESCE(p_asset_ids, '{}')) AS x(id);

  -- redeem: an unredeemed, unrevoked, unexpired ledger row, or a new row for
  -- an unrecorded kid; 0 rows -> the key is used up
  INSERT INTO users.space_creation_keys AS k (key_id, expires_at, redeemed_at, redeemed_by, space_id)
  VALUES (p_key_id, p_key_expires_at, now(), p_creator, v_space_id)
  ON CONFLICT (key_id) DO UPDATE
    SET redeemed_at = now(), redeemed_by = p_creator, space_id = v_space_id
    WHERE k.redeemed_at IS NULL
      AND k.revoked_at IS NULL
      AND (k.expires_at IS NULL OR k.expires_at > now())
  RETURNING k.key_id INTO v_redeemed;
  IF v_redeemed IS NULL THEN
    RAISE EXCEPTION 'Schlüssel ungültig, widerrufen oder bereits eingelöst' USING ERRCODE = '42501';
  END IF;

  PERFORM users.set_user_space(p_creator, v_space_id);

  space_id := v_space_id;
  invite_code := v_code;
  RETURN NEXT;
END;
$$;
