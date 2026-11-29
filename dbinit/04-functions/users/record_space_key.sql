-- =============================================================================
-- users.record_space_key(p_key_id, p_expires_at, p_note)
-- Depends on: users.space_creation_keys, users.has_role,
--             auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- Records a freshly minted space setup key (its kid; the signed token is
-- never stored) in the ledger, so the admin UI can list and revoke it.
-- Platform admins only (user JWT, 42501 otherwise); a kid can be recorded
-- once (23505). The key's signature is checked by the Next server action,
-- redemption happens in users.create_space.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.record_space_key(
  p_key_id     uuid,
  p_expires_at timestamptz,
  p_note       text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT users.has_role('admin') THEN
    RAISE EXCEPTION 'Unauthorized: platform admins only' USING ERRCODE = '42501';
  END IF;
  IF p_key_id IS NULL THEN
    RAISE EXCEPTION 'Key id required' USING ERRCODE = '22023';
  END IF;

  INSERT INTO users.space_creation_keys (key_id, minted_by, expires_at, note)
  VALUES (p_key_id, auth.uid(), p_expires_at, NULLIF(btrim(p_note), ''));
END;
$$;
