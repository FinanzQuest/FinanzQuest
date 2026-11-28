-- =============================================================================
-- users.space_creation_keys
-- Depends on: auth.users, users.spaces
-- -----------------------------------------------------------------------------
-- Ledger of the signed space setup keys platform admins mint. The token itself
-- (HMAC-signed) is never stored, only its id (kid). A key is single-use:
-- redeeming sets redeemed_at/redeemed_by/space_id in one atomic UPDATE
-- WHERE redeemed_at IS NULL AND revoked_at IS NULL AND not expired.
-- Written only by SECURITY DEFINER functions.
-- =============================================================================

CREATE TABLE IF NOT EXISTS users.space_creation_keys (
  key_id      uuid        PRIMARY KEY,
  minted_by   uuid        REFERENCES auth.users (id) ON DELETE SET NULL,
  minted_at   timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz,
  note        text        CONSTRAINT space_creation_keys_note_length CHECK (char_length(note) <= 200),
  redeemed_at timestamptz,
  redeemed_by uuid        REFERENCES auth.users (id) ON DELETE SET NULL,
  space_id    bigint      REFERENCES users.spaces (id) ON DELETE SET NULL,
  revoked_at  timestamptz
);
