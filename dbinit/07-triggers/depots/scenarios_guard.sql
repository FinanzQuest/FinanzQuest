-- =============================================================================
-- Triggers guarding depots.scenarios and depots.scenario_rules
-- Depends on: depots.scenarios_guard, depots.scenario_rules_guard
-- -----------------------------------------------------------------------------
-- Freeze mechanics after a scenario left 'draft' (see the functions).
-- =============================================================================

DROP TRIGGER IF EXISTS scenarios_guard ON depots.scenarios;
CREATE TRIGGER scenarios_guard
BEFORE UPDATE OR DELETE ON depots.scenarios
FOR EACH ROW EXECUTE FUNCTION depots.scenarios_guard();

DROP TRIGGER IF EXISTS scenario_rules_guard ON depots.scenario_rules;
CREATE TRIGGER scenario_rules_guard
BEFORE INSERT OR UPDATE OR DELETE ON depots.scenario_rules
FOR EACH ROW EXECUTE FUNCTION depots.scenario_rules_guard();
