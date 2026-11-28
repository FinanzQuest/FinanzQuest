-- =============================================================================
-- MIGRATION 2026-12-23: scenario admin editor support
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-23_scenario_admin.sql
--
-- * New: depots.save_scenario (atomic save of scenario + rules + events).
-- * Admins may read all scenario_runs (run counts in the editor).
-- Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

\ir ../04-functions/depots/save_scenario.sql
\ir ../09-policies/depots/scenario_runs.sql
\ir ../10-grants/depots/scenarios.sql

COMMIT;
