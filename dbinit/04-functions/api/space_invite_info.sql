-- =============================================================================
-- api.space_invite_info(p_code)
-- Depends on: users.space_invites, users.spaces
-- -----------------------------------------------------------------------------
-- What the join page (/join/<code>) shows before login: the space's id (to
-- recognise an existing membership) and name,
-- its allowed email domains and whether the invite can be used (archived /
-- enabled). No members or settings beyond that. No row for unknown
-- codes. In schema api (not users) because anon has USAGE only on api and
-- depots; granting anon the users schema would expose its PUBLIC-executable
-- functions.
-- =============================================================================

CREATE OR REPLACE FUNCTION api.space_invite_info(p_code text)
RETURNS TABLE (space_id bigint, name text, allowed_email_domains text[], is_archived boolean, is_enabled boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.id, s.name, s.allowed_email_domains, s.archived_at IS NOT NULL, i.enabled
  FROM users.space_invites i
  JOIN users.spaces s ON s.id = i.space_id
  WHERE i.code = p_code
    AND NOT s.is_public;
$$;
