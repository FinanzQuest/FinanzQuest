-- =============================================================================
-- users.space_of(p_user_id)
-- Depends on: users.space_memberships, users.public_space_id
-- -----------------------------------------------------------------------------
-- The space a user belongs to: their membership, else the public space (also
-- for NULL / unknown ids). Internal helper (takes any user id): no client
-- EXECUTE; clients use users.current_space_id().
-- =============================================================================

CREATE OR REPLACE FUNCTION users.space_of(p_user_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    (SELECT m.space_id FROM users.space_memberships m WHERE m.user_id = p_user_id),
    users.public_space_id()
  );
$$;
