-- =============================================================================
-- MIGRATION 2026-12-18: space members overview with return and rank
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-18_space_members_return.sql
--
-- Needs 2026-12-17_spaces_lifecycle.sql.
--   - users.space_members_overview(bigint) returns four more columns
--     (active_depot_id, active_value, active_return, space_rank); the return
--     type changes, so the function is dropped and recreated with explicit
--     grants (no PUBLIC EXECUTE).
-- Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

DROP FUNCTION IF EXISTS users.space_members_overview(bigint);
\ir ../04-functions/users/space_members_overview.sql
\ir ../10-grants/users/space_members_overview.sql

COMMIT;
