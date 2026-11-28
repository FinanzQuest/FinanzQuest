-- =============================================================================
-- RLS for depots.scenarios, scenario_days, scenario_rules, scenario_events
-- Depends on: the tables, users.has_role
-- -----------------------------------------------------------------------------
-- scenarios: every logged-in user reads published ones, admins read all and
-- are the only writers. rules / events: admin only. scenario_days: read-only
-- for admins (rows are written by depots.publish_scenario, SECURITY DEFINER).
-- =============================================================================

ALTER TABLE depots.scenarios       ENABLE ROW LEVEL SECURITY;
ALTER TABLE depots.scenario_days   ENABLE ROW LEVEL SECURITY;
ALTER TABLE depots.scenario_rules  ENABLE ROW LEVEL SECURITY;
ALTER TABLE depots.scenario_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read published scenarios, admins all" ON depots.scenarios;
CREATE POLICY "Read published scenarios, admins all" ON depots.scenarios
FOR SELECT TO authenticated
USING (status = 'published' OR users.has_role('admin'));

DROP POLICY IF EXISTS "Admins insert scenarios" ON depots.scenarios;
CREATE POLICY "Admins insert scenarios" ON depots.scenarios
FOR INSERT TO authenticated
WITH CHECK (users.has_role('admin'));

DROP POLICY IF EXISTS "Admins update scenarios" ON depots.scenarios;
CREATE POLICY "Admins update scenarios" ON depots.scenarios
FOR UPDATE TO authenticated
USING (users.has_role('admin')) WITH CHECK (users.has_role('admin'));

DROP POLICY IF EXISTS "Admins delete scenarios" ON depots.scenarios;
CREATE POLICY "Admins delete scenarios" ON depots.scenarios
FOR DELETE TO authenticated
USING (users.has_role('admin'));

DROP POLICY IF EXISTS "Admins read scenario_days" ON depots.scenario_days;
CREATE POLICY "Admins read scenario_days" ON depots.scenario_days
FOR SELECT TO authenticated
USING (users.has_role('admin'));

DROP POLICY IF EXISTS "Admins read scenario_rules" ON depots.scenario_rules;
CREATE POLICY "Admins read scenario_rules" ON depots.scenario_rules
FOR SELECT TO authenticated USING (users.has_role('admin'));
DROP POLICY IF EXISTS "Admins insert scenario_rules" ON depots.scenario_rules;
CREATE POLICY "Admins insert scenario_rules" ON depots.scenario_rules
FOR INSERT TO authenticated WITH CHECK (users.has_role('admin'));
DROP POLICY IF EXISTS "Admins update scenario_rules" ON depots.scenario_rules;
CREATE POLICY "Admins update scenario_rules" ON depots.scenario_rules
FOR UPDATE TO authenticated
USING (users.has_role('admin')) WITH CHECK (users.has_role('admin'));
DROP POLICY IF EXISTS "Admins delete scenario_rules" ON depots.scenario_rules;
CREATE POLICY "Admins delete scenario_rules" ON depots.scenario_rules
FOR DELETE TO authenticated USING (users.has_role('admin'));

DROP POLICY IF EXISTS "Admins read scenario_events" ON depots.scenario_events;
CREATE POLICY "Admins read scenario_events" ON depots.scenario_events
FOR SELECT TO authenticated USING (users.has_role('admin'));
DROP POLICY IF EXISTS "Admins insert scenario_events" ON depots.scenario_events;
CREATE POLICY "Admins insert scenario_events" ON depots.scenario_events
FOR INSERT TO authenticated WITH CHECK (users.has_role('admin'));
DROP POLICY IF EXISTS "Admins update scenario_events" ON depots.scenario_events;
CREATE POLICY "Admins update scenario_events" ON depots.scenario_events
FOR UPDATE TO authenticated
USING (users.has_role('admin')) WITH CHECK (users.has_role('admin'));
DROP POLICY IF EXISTS "Admins delete scenario_events" ON depots.scenario_events;
CREATE POLICY "Admins delete scenario_events" ON depots.scenario_events
FOR DELETE TO authenticated USING (users.has_role('admin'));
