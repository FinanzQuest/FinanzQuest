-- =============================================================================
-- RLS for depots.scenario_runs, scenario_trades, scenario_rewards
-- Depends on: the tables
-- -----------------------------------------------------------------------------
-- Users read their own rows. No client write policies: every write goes
-- through the SECURITY DEFINER record_scenario_* functions.
-- =============================================================================

ALTER TABLE depots.scenario_runs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE depots.scenario_trades  ENABLE ROW LEVEL SECURITY;
ALTER TABLE depots.scenario_rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read own scenario_runs" ON depots.scenario_runs;
CREATE POLICY "Read own scenario_runs" ON depots.scenario_runs
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));

-- the scenario editor shows run counts
DROP POLICY IF EXISTS "Admins read scenario_runs" ON depots.scenario_runs;
CREATE POLICY "Admins read scenario_runs" ON depots.scenario_runs
FOR SELECT TO authenticated
USING (users.has_role('admin'));

DROP POLICY IF EXISTS "Read own scenario_trades" ON depots.scenario_trades;
CREATE POLICY "Read own scenario_trades" ON depots.scenario_trades
FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM depots.scenario_runs r
  WHERE r.id = scenario_trades.run_id AND r.user_id = (SELECT auth.uid())
));

DROP POLICY IF EXISTS "Read own scenario_rewards" ON depots.scenario_rewards;
CREATE POLICY "Read own scenario_rewards" ON depots.scenario_rewards
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));
