-- =============================================================================
-- MIGRATION 2026-12-21: scenario runs ("Szenarien", step 2)
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-21_scenario_runs.sql
--
-- Adds depots.scenario_runs / scenario_trades / scenario_rewards (own rows
-- readable, no client writes), the server clock depots.scenario_run_day and
-- the run RPCs start_scenario_run, get_scenario_state, set_scenario_paused,
-- trade_scenario, abandon_scenario_run (workers record_scenario_* / read_scenario_state
-- without client EXECUTE). No reward payout yet. Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

\ir ../03-tables/depots/scenario_runs.sql
\ir ../03-tables/depots/scenario_trades.sql
\ir ../03-tables/depots/scenario_rewards.sql

\ir ../04-functions/depots/scenario_run_day.sql
\ir ../04-functions/depots/record_scenario_start.sql
\ir ../04-functions/depots/start_scenario_run.sql
\ir ../04-functions/depots/read_scenario_state.sql
\ir ../04-functions/depots/get_scenario_state.sql
\ir ../04-functions/depots/record_scenario_pause.sql
\ir ../04-functions/depots/set_scenario_paused.sql
\ir ../04-functions/depots/record_scenario_trade.sql
\ir ../04-functions/depots/trade_scenario.sql
\ir ../04-functions/depots/record_scenario_abandon.sql
\ir ../04-functions/depots/abandon_scenario_run.sql

\ir ../09-policies/depots/scenario_runs.sql
\ir ../10-grants/depots/scenario_runs.sql

COMMIT;
