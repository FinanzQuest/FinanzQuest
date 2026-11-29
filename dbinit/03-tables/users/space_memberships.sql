-- =============================================================================
-- users.space_memberships
-- Depends on: auth.users, users.spaces
-- -----------------------------------------------------------------------------
-- The space a user belongs to (at most one: user_id is the key). No row =
-- public space (users.space_of). Written only by SECURITY DEFINER functions.
-- =============================================================================

CREATE TABLE IF NOT EXISTS users.space_memberships (
  user_id   uuid        PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  space_id  bigint      NOT NULL REFERENCES users.spaces (id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_space_memberships_space ON users.space_memberships (space_id);
