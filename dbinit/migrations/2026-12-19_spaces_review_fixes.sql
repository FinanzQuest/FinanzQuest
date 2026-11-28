-- =============================================================================
-- MIGRATION 2026-12-19: spaces review fixes
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-19_spaces_review_fixes.sql
--
-- Needs 2026-12-18_space_members_return.sql.
--   - missing EXECUTE grants: depots.get_transactions_with_position
--     (authenticated), users.is_superuser_session (revoked from PUBLIC only,
--     definer-internal), users.grant_teacher (explicit REVOKE);
--   - auth_admin (GoTrue fork) inserts depots: USAGE on schema users and
--     EXECUTE on the column defaults users.public_space_id /
--     depots.random_depot_name;
--   - api.space_invite_info returns space_id (return type change: dropped and
--     recreated with explicit grants);
--   - users.space_members_overview: leaderboard rank, streak, current_values
--     read once (return type change: dropped and recreated);
--   - users.update_space_settings takes an optional p_asset_ids bigint[]
--     (new signature: the 5-argument function is dropped).
-- Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

\ir ../08-roles/auth_admin.sql
\ir ../10-grants/depots/random_depot_name.sql
\ir ../10-grants/users/public_space_id.sql
\ir ../10-grants/depots/get_transactions_with_position.sql
\ir ../10-grants/users/is_superuser_session.sql
\ir ../10-grants/users/grant_teacher.sql

DROP FUNCTION IF EXISTS api.space_invite_info(text);
\ir ../04-functions/api/space_invite_info.sql
\ir ../10-grants/api/space_invite_info.sql

DROP FUNCTION IF EXISTS users.space_members_overview(bigint);
\ir ../04-functions/users/space_members_overview.sql
\ir ../10-grants/users/space_members_overview.sql

DROP FUNCTION IF EXISTS users.update_space_settings(bigint, text, text[], AssetType[], users.asset_list_mode);
\ir ../04-functions/users/update_space_settings.sql
\ir ../10-grants/users/update_space_settings.sql

COMMIT;
