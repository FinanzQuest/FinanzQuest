-- =============================================================================
-- depots.scenario_rewards
-- Depends on: depots.scenarios, depots.scenario_runs, depots.depots, auth.users
-- -----------------------------------------------------------------------------
-- Virtual cash rewards earned with scenarios, at most once per user, scenario
-- and kind (base: min_return reached, bonus: strategy score reached).
-- paid_at / depot_id stay NULL while the reward is pending (no depot chosen).
-- Written only by SECURITY DEFINER functions (depots.record_scenario_finish).
-- Deleting the scenario (or run) deletes its reward rows, pending ones
-- included; paid amounts stay in the depot (the movement transaction stays).
-- =============================================================================

CREATE TABLE IF NOT EXISTS depots.scenario_rewards (
  user_id        uuid   NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  scenario_id    bigint NOT NULL REFERENCES depots.scenarios (id) ON DELETE CASCADE,
  kind           text   NOT NULL CHECK (kind IN ('base', 'bonus')),
  run_id         bigint NOT NULL REFERENCES depots.scenario_runs (id) ON DELETE CASCADE,
  virtual_amount numeric NOT NULL CHECK (virtual_amount >= 0),
  depot_id       bigint REFERENCES depots.depots (id) ON DELETE SET NULL,
  paid_at        timestamptz,
  transaction_id bigint REFERENCES depots.transactions (id) ON DELETE SET NULL,
  CONSTRAINT scenario_rewards_pkey PRIMARY KEY (user_id, scenario_id, kind)
);

CREATE INDEX IF NOT EXISTS idx_scenario_rewards_scenario ON depots.scenario_rewards (scenario_id);
CREATE INDEX IF NOT EXISTS idx_scenario_rewards_run ON depots.scenario_rewards (run_id);
CREATE INDEX IF NOT EXISTS idx_scenario_rewards_depot ON depots.scenario_rewards (depot_id);
CREATE INDEX IF NOT EXISTS idx_scenario_rewards_transaction ON depots.scenario_rewards (transaction_id) WHERE transaction_id IS NOT NULL;
