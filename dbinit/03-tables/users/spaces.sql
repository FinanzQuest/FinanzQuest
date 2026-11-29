-- =============================================================================
-- users.spaces
-- Depends on: auth.users, public.AssetType, users.asset_list_mode
-- -----------------------------------------------------------------------------
-- A space groups users (a class, a course). Every user is in exactly one
-- space: a users.space_memberships row, or the single public space
-- (is_public) when there is none. Leaderboard, profiles and teacher views are
-- scoped to the caller's space. Written only by SECURITY DEFINER functions.
--
-- allowed_email_domains: lowercase domains without '@' that may join (exact
-- match on the domain of auth.users.email); empty = any.
-- allowed_asset_types + asset_list_mode + users.space_asset_list decide which
-- assets members may trade (users.asset_allowed_in_space).
-- archived_at: soft delete; the public space can never be archived.
-- =============================================================================

CREATE TABLE IF NOT EXISTS users.spaces (
  id                    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name                  text        NOT NULL
                        CONSTRAINT spaces_name_length CHECK (name = btrim(name) AND char_length(name) BETWEEN 1 AND 60),
  is_public             boolean     NOT NULL DEFAULT false,
  allowed_email_domains text[]      NOT NULL DEFAULT '{}'
                        CONSTRAINT spaces_email_domains_valid CHECK (
                          cardinality(allowed_email_domains) <= 50
                          AND array_position(allowed_email_domains, NULL) IS NULL
                          AND (cardinality(allowed_email_domains) = 0
                               OR array_to_string(allowed_email_domains, ',') ~
                                  '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(,[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+)*$')
                        ),
  allowed_asset_types   AssetType[] NOT NULL DEFAULT enum_range(NULL::AssetType),
  asset_list_mode       users.asset_list_mode NOT NULL DEFAULT 'blocklist',
  created_by            uuid        REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  archived_at           timestamptz,
  CONSTRAINT spaces_public_not_archived CHECK (NOT (is_public AND archived_at IS NOT NULL))
);

-- at most one public space
CREATE UNIQUE INDEX IF NOT EXISTS spaces_one_public ON users.spaces (is_public) WHERE is_public;

-- the public space itself (default for everyone without a membership)
INSERT INTO users.spaces (name, is_public)
VALUES ('Öffentlich', true)
ON CONFLICT (is_public) WHERE is_public DO NOTHING;
