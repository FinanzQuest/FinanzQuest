-- =============================================================================
-- users.revoke_space_key(p_key_id)
-- Depends on: users.space_creation_keys, users.has_role
-- -----------------------------------------------------------------------------
-- Revokes an unredeemed space setup key. Platform admins only (user JWT,
-- 42501 otherwise). A kid that was never recorded gets a revoked ledger row,
-- so users.create_space (which accepts unrecorded but validly signed keys)
-- rejects it as well. Already redeemed keys: 22023. Idempotent otherwise.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.revoke_space_key(p_key_id uuid)
RETURNS void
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
  IF EXISTS (SELECT 1 FROM users.space_creation_keys k
             WHERE k.key_id = p_key_id AND k.redeemed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Schlüssel wurde bereits eingelöst' USING ERRCODE = '22023';
  END IF;

  INSERT INTO users.space_creation_keys AS k (key_id, revoked_at)
  VALUES (p_key_id, now())
  ON CONFLICT (key_id) DO UPDATE
    SET revoked_at = COALESCE(k.revoked_at, now())
    WHERE k.redeemed_at IS NULL;
END;
$$;
