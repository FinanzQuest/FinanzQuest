-- =============================================================================
-- MIGRATION 2026-12-13: account deletion cleanup + depot settings
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-13_account_deletion_and_depot_settings.sql
--
-- Adds trigger users.on_auth_user_deleted on auth.users (deletes solo depots,
-- removes the id from shared depots, nulls transactions.user_id), the RPCs
-- depots.delete_own_depot and depots.rename_depot, and simplifies
-- users.cleanup_guests to rely on the trigger. Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

\ir ../04-functions/users/on_auth_user_deleted.sql
\ir ../10-grants/users/on_auth_user_deleted.sql
\ir ../07-triggers/users/on_auth_user_deleted.sql

\ir ../04-functions/depots/delete_own_depot.sql
\ir ../10-grants/depots/delete_own_depot.sql
\ir ../04-functions/depots/rename_depot.sql
\ir ../10-grants/depots/rename_depot.sql

\ir ../04-functions/users/cleanup_guests.sql
\ir ../10-grants/users/cleanup_guests.sql

COMMIT;
