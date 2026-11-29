-- =============================================================================
-- FUNCTION users.last_activity(p_user_id uuid) RETURNS timestamptz
-- Depends on: auth.users, auth.sessions, auth.refresh_tokens (GoTrue)
-- -----------------------------------------------------------------------------
-- Last activity of an account: newest of last sign-in, session update, refresh
-- token update (token refreshes keep an open session alive) and creation.
-- Internal helper for the inactivity cleanup; no client EXECUTE.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.last_activity(p_user_id uuid)
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT GREATEST(
    u.last_sign_in_at,
    (SELECT max(s.updated_at) FROM auth.sessions s WHERE s.user_id = u.id),
    (SELECT max(r.updated_at) FROM auth.refresh_tokens r WHERE r.user_id = u.id::text),
    u.created_at
  )
  FROM auth.users u
  WHERE u.id = p_user_id;
$$;
