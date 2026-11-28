-- =============================================================================
-- MIGRATION 2026-12-20: scenarios catalog ("Szenarien")
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-20_scenarios_catalog.sql
--
-- Adds depots.scenarios / scenario_days / scenario_rules / scenario_events,
-- the guard triggers that freeze mechanics after publish, the admin RPC
-- depots.publish_scenario, RLS (published readable by everyone, rest admin
-- only) and grants. Runs/trades/rewards follow in a later migration. Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

\ir ../03-tables/depots/scenarios.sql
\ir ../03-tables/depots/scenario_days.sql
\ir ../03-tables/depots/scenario_rules.sql
\ir ../03-tables/depots/scenario_events.sql

\ir ../04-functions/depots/scenarios_guard.sql
\ir ../04-functions/depots/scenario_rules_guard.sql
\ir ../04-functions/depots/publish_scenario.sql
\ir ../07-triggers/depots/scenarios_guard.sql

\ir ../09-policies/depots/scenarios.sql
\ir ../10-grants/depots/scenarios.sql

COMMIT;
