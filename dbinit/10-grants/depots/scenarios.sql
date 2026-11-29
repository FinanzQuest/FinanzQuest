-- =============================================================================
-- GRANTs targeting depots.scenarios, scenario_days, scenario_rules,
-- scenario_events and depots.publish_scenario
-- -----------------------------------------------------------------------------
-- Table privileges are broad for authenticated, but RLS (09-policies) limits
-- every write to admins and reads of drafts / days / rules / events to admins.
-- publish_scenario checks the admin role itself.
-- =============================================================================

GRANT SELECT, INSERT, UPDATE, DELETE ON depots.scenarios       TO authenticated;
GRANT SELECT                         ON depots.scenario_days   TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON depots.scenario_rules  TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON depots.scenario_events TO authenticated;

REVOKE EXECUTE ON FUNCTION depots.publish_scenario(bigint) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION depots.publish_scenario(bigint) TO authenticated;

-- Admin editor: atomic save (2026-12-20_scenarios.sql)
REVOKE EXECUTE ON FUNCTION depots.save_scenario(jsonb, jsonb, jsonb) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION depots.save_scenario(jsonb, jsonb, jsonb) TO authenticated;

-- Admin run counts per scenario (checks the admin role itself)
REVOKE EXECUTE ON FUNCTION depots.scenario_run_counts() FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION depots.scenario_run_counts() TO authenticated;
