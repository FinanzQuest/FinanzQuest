-- =============================================================================
-- MIGRATION 2026-12-22: scenario evaluation and rewards ("Szenarien", step 3)
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-22_scenario_rewards.sql
--
-- * scenario_rewards.transaction_id (ledger row of a payout).
-- * New: evaluate_scenario_run (internal), record_scenario_finish /
--   finish_scenario_run (score + rewards, payout as 'movement'),
--   read_scenario_result / get_scenario_result.
-- * Replaced step-2 functions: trades are allowed while paused; a trade or
--   pause toggle at/past the last day -> 22023; get_scenario_state returns
--   events up to the current day (new key 'events').
-- Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

ALTER TABLE depots.scenario_rewards
  ADD COLUMN IF NOT EXISTS transaction_id bigint REFERENCES depots.transactions (id) ON DELETE SET NULL;
\ir ../03-tables/depots/scenario_rewards.sql

-- replaced step-2 functions
\ir ../04-functions/depots/record_scenario_trade.sql
\ir ../04-functions/depots/trade_scenario.sql
\ir ../04-functions/depots/record_scenario_pause.sql
\ir ../04-functions/depots/read_scenario_state.sql
\ir ../04-functions/depots/get_scenario_state.sql

-- new
\ir ../04-functions/depots/evaluate_scenario_run.sql
\ir ../04-functions/depots/record_scenario_finish.sql
\ir ../04-functions/depots/finish_scenario_run.sql
\ir ../04-functions/depots/read_scenario_result.sql
\ir ../04-functions/depots/get_scenario_result.sql

\ir ../10-grants/depots/scenario_runs.sql

COMMIT;
