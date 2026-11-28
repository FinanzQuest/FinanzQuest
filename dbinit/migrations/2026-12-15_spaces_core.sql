-- =============================================================================
-- MIGRATION 2026-12-15: spaces (core)
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-15_spaces_core.sql
--
-- Adds type users.asset_list_mode, the space tables (users.spaces with the
-- public space row, space_memberships, space_admins, space_invites,
-- space_asset_list, space_creation_keys) with RLS (read-only for clients),
-- depots.depots.space_id (existing depots -> public space; NOT NULL + FK +
-- index), the helpers users.public_space_id / space_of / current_space_id /
-- can_manage_space / asset_allowed_in_space, depots.can_manage_depot /
-- is_depot_visible, and makes depots.new_depot_for_user set space_id.
-- Every existing teacher gets one space they own (no members moved).
-- Existing policies/views are scoped in 2026-12-16_spaces_scoping.sql.
-- Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

-- 02-types/asset_list_mode.sql (CREATE TYPE has no IF NOT EXISTS)
DO $$
BEGIN
  IF to_regtype('users.asset_list_mode') IS NULL THEN
    CREATE TYPE users.asset_list_mode AS ENUM ('allowlist', 'blocklist');
  END IF;
END $$;

\ir ../03-tables/users/spaces.sql
\ir ../03-tables/users/space_memberships.sql
\ir ../03-tables/users/space_admins.sql
\ir ../03-tables/users/space_invites.sql
\ir ../03-tables/users/space_asset_list.sql
\ir ../03-tables/users/space_creation_keys.sql
\ir ../04-functions/users/public_space_id.sql

-- depots.depots.space_id: add nullable, move every depot to the public space,
-- then NOT NULL + default + FK + index (as in 03-tables/depots/depots.sql)
ALTER TABLE depots.depots ADD COLUMN IF NOT EXISTS space_id bigint;
UPDATE depots.depots SET space_id = users.public_space_id() WHERE space_id IS NULL;
ALTER TABLE depots.depots ALTER COLUMN space_id SET DEFAULT users.public_space_id();
ALTER TABLE depots.depots ALTER COLUMN space_id SET NOT NULL;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
                 WHERE conname = 'depots_space_id_fkey' AND conrelid = 'depots.depots'::regclass) THEN
    ALTER TABLE depots.depots ADD CONSTRAINT depots_space_id_fkey
      FOREIGN KEY (space_id) REFERENCES users.spaces (id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_depots_space ON depots.depots (space_id);

\ir ../04-functions/users/space_of.sql
\ir ../04-functions/users/current_space_id.sql
\ir ../04-functions/users/can_manage_space.sql
\ir ../04-functions/users/asset_allowed_in_space.sql
\ir ../04-functions/depots/can_manage_depot.sql
\ir ../04-functions/depots/is_depot_visible.sql
\ir ../04-functions/depots/new_depot_for_user.sql

DROP POLICY IF EXISTS "Members and managers can read spaces" ON users.spaces;
DROP POLICY IF EXISTS "Own membership and managers can read space_memberships" ON users.space_memberships;
DROP POLICY IF EXISTS "Own rows and managers can read space_admins" ON users.space_admins;
DROP POLICY IF EXISTS "Managers can read space_invites" ON users.space_invites;
DROP POLICY IF EXISTS "Members and managers can read space_asset_list" ON users.space_asset_list;
DROP POLICY IF EXISTS "Admins can read space_creation_keys" ON users.space_creation_keys;
\ir ../09-policies/users/spaces.sql
\ir ../09-policies/users/space_memberships.sql
\ir ../09-policies/users/space_admins.sql
\ir ../09-policies/users/space_invites.sql
\ir ../09-policies/users/space_asset_list.sql
\ir ../09-policies/users/space_creation_keys.sql

\ir ../10-grants/users/spaces.sql
\ir ../10-grants/users/space_memberships.sql
\ir ../10-grants/users/space_admins.sql
\ir ../10-grants/users/space_invites.sql
\ir ../10-grants/users/space_asset_list.sql
\ir ../10-grants/users/space_creation_keys.sql
\ir ../10-grants/users/public_space_id.sql
\ir ../10-grants/users/space_of.sql
\ir ../10-grants/users/current_space_id.sql
\ir ../10-grants/users/can_manage_space.sql
\ir ../10-grants/users/asset_allowed_in_space.sql
\ir ../10-grants/depots/can_manage_depot.sql
\ir ../10-grants/depots/is_depot_visible.sql
\ir ../10-grants/depots/new_depot_for_user.sql

-- One owned space per existing teacher (the global teacher role is retired
-- later). Nobody is moved: the teacher shares the invite link. Teachers who
-- already own a space are skipped, so this is re-runnable.
DO $$
DECLARE
  t record;
  v_space_id bigint;
BEGIN
  FOR t IN
    SELECT r.user_id, NULLIF(btrim(u.raw_user_meta_data ->> 'name'), '') AS name
    FROM users.special_roles r
    JOIN auth.users u ON u.id = r.user_id
    WHERE r.user_role = 'teacher'
      AND NOT EXISTS (SELECT 1 FROM users.space_admins a
                      WHERE a.user_id = r.user_id AND a.is_owner)
    ORDER BY r.granted_at
  LOOP
    INSERT INTO users.spaces (name, created_by)
    VALUES (CASE WHEN t.name IS NULL THEN 'Mein Space'
                 ELSE btrim(left('Klasse von ' || t.name, 60)) END,
            t.user_id)
    RETURNING id INTO v_space_id;
    INSERT INTO users.space_admins (space_id, user_id, is_owner) VALUES (v_space_id, t.user_id, true);
    INSERT INTO users.space_invites (space_id) VALUES (v_space_id);
  END LOOP;
END $$;

COMMIT;
