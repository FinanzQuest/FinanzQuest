-- =============================================================================
-- users.join_space(p_code)
-- Depends on: users.space_invites, users.spaces, users.set_user_space,
--             auth.users, auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- Joins the space of an invite code (/join/<code>) and moves the caller's
-- depots into it. Rejected (42501) for guests (upgrade first), unconfirmed
-- emails and email domains outside the space's allowed list (exact lowercase
-- match on the domain of auth.users.email; empty list = any). Unknown,
-- disabled or archived invites: P0002. Joining the current space again is a
-- no-op. Returns the space id.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.join_space(p_code text)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_user     auth.users%ROWTYPE;
  v_space    users.spaces%ROWTYPE;
  v_domain   text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Nicht angemeldet' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_user FROM auth.users u WHERE u.id = v_uid;
  IF NOT FOUND OR v_user.is_anonymous THEN
    RAISE EXCEPTION 'Gäste können keinem Space beitreten' USING ERRCODE = '42501';
  END IF;
  IF v_user.email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Bitte bestätige zuerst deine E-Mail-Adresse' USING ERRCODE = '42501';
  END IF;

  SELECT s.* INTO v_space
  FROM users.space_invites i
  JOIN users.spaces s ON s.id = i.space_id
  WHERE i.code = p_code
    AND i.enabled
    AND s.archived_at IS NULL
    AND NOT s.is_public;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Einladungslink ungültig' USING ERRCODE = 'P0002';
  END IF;

  v_domain := lower(substring(v_user.email FROM '@([^@]+)$'));
  IF cardinality(v_space.allowed_email_domains) > 0
     AND (v_domain IS NULL OR NOT v_domain = ANY (v_space.allowed_email_domains)) THEN
    RAISE EXCEPTION 'Deine E-Mail-Domain ist für diesen Space nicht zugelassen' USING ERRCODE = '42501';
  END IF;

  PERFORM users.set_user_space(v_uid, v_space.id);
  RETURN v_space.id;
END;
$$;
