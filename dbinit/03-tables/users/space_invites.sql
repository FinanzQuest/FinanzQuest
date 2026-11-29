-- =============================================================================
-- users.space_invites
-- Depends on: users.spaces
-- -----------------------------------------------------------------------------
-- One invite link per space (/join/<code>). Rotating replaces the code;
-- enabled = false pauses joining. Written only by SECURITY DEFINER functions.
-- =============================================================================

CREATE TABLE IF NOT EXISTS users.space_invites (
  space_id   bigint      PRIMARY KEY REFERENCES users.spaces (id) ON DELETE CASCADE,
  code       text        NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  enabled    boolean     NOT NULL DEFAULT true,
  rotated_at timestamptz NOT NULL DEFAULT now()
);
