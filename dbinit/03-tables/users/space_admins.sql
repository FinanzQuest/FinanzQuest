-- =============================================================================
-- users.space_admins
-- Depends on: auth.users, users.spaces
-- -----------------------------------------------------------------------------
-- Who manages a space (users.can_manage_space). Independent of membership: a
-- space admin need not be a member. is_owner marks the creator. The public
-- space has no admins (only platform admins manage it). Written only by
-- SECURITY DEFINER functions.
-- =============================================================================

CREATE TABLE IF NOT EXISTS users.space_admins (
  space_id   bigint      NOT NULL REFERENCES users.spaces (id) ON DELETE CASCADE,
  user_id    uuid        NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  is_owner   boolean     NOT NULL DEFAULT false,
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (space_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_space_admins_user ON users.space_admins (user_id);
