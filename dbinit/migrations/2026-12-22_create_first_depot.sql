-- =============================================================================
-- MIGRATION 2026-12-22: depots.create_first_depot
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-22_create_first_depot.sql
--
-- Idempotent "first depot" creation under a per-user advisory lock (replaces
-- the frontend's check-then-insert, which two tabs could both pass).
-- Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

\ir ../04-functions/depots/create_first_depot.sql
\ir ../10-grants/depots/create_first_depot.sql

COMMIT;
