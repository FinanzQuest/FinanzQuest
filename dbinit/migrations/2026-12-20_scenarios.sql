-- =============================================================================
-- MIGRATION 2026-12-20: scenarios ("Szenarien")
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-20_scenarios.sql
--
-- * Catalog: depots.scenarios / scenario_days / scenario_rules / scenario_events,
--   guard triggers (mechanics frozen after publish), publish_scenario,
--   save_scenario (atomic editor save), scenario_run_counts (admin), RLS.
-- * Runs: scenario_runs / scenario_trades / scenario_rewards, the server clock
--   and the run RPCs (start, state, pause, trade, abandon).
-- * Evaluation and rewards: evaluate / finish / result functions.
-- Everything is created before the grants run. Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

-- tables (catalog, then runs)
\ir ../03-tables/depots/scenarios.sql
\ir ../03-tables/depots/scenario_days.sql
\ir ../03-tables/depots/scenario_rules.sql
\ir ../03-tables/depots/scenario_events.sql
\ir ../03-tables/depots/scenario_runs.sql
\ir ../03-tables/depots/scenario_trades.sql
\ir ../03-tables/depots/scenario_rewards.sql

-- re-run on a DB that has the older constraint (min_bonus_score = 0 allowed)
ALTER TABLE depots.scenarios DROP CONSTRAINT IF EXISTS scenarios_min_bonus_score_check;
ALTER TABLE depots.scenarios ADD CONSTRAINT scenarios_min_bonus_score_check
  CHECK (min_bonus_score > 0 AND min_bonus_score <= 1);

-- functions
\ir ../04-functions/depots/scenarios_guard.sql
\ir ../04-functions/depots/scenario_rules_guard.sql
\ir ../04-functions/depots/publish_scenario.sql
\ir ../04-functions/depots/save_scenario.sql
\ir ../04-functions/depots/scenario_run_counts.sql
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
\ir ../04-functions/depots/evaluate_scenario_run.sql
\ir ../04-functions/depots/record_scenario_finish.sql
\ir ../04-functions/depots/finish_scenario_run.sql
\ir ../04-functions/depots/read_scenario_result.sql
\ir ../04-functions/depots/get_scenario_result.sql

-- triggers, policies, grants
\ir ../07-triggers/depots/scenarios_guard.sql
\ir ../09-policies/depots/scenarios.sql
\ir ../09-policies/depots/scenario_runs.sql
\ir ../10-grants/depots/scenarios.sql
\ir ../10-grants/depots/scenario_runs.sql

COMMIT;
