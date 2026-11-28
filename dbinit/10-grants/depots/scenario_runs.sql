-- =============================================================================
-- GRANTs targeting depots.scenario_runs, scenario_trades, scenario_rewards and
-- the scenario run functions
-- -----------------------------------------------------------------------------
-- Tables are read-only for clients (RLS limits reads to own rows). Clients
-- call the wrappers; the workers (take any user id and time) and the clock
-- helper have no client EXECUTE.
-- =============================================================================

GRANT SELECT ON depots.scenario_runs    TO authenticated;
GRANT SELECT ON depots.scenario_trades  TO authenticated;
GRANT SELECT ON depots.scenario_rewards TO authenticated;

REVOKE EXECUTE ON FUNCTION depots.start_scenario_run(bigint)                         FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.get_scenario_state(bigint, integer)                FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.set_scenario_paused(bigint, boolean)               FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.trade_scenario(bigint, text, numeric, numeric)     FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.abandon_scenario_run(bigint)                       FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION depots.start_scenario_run(bigint)                         TO authenticated;
GRANT  EXECUTE ON FUNCTION depots.get_scenario_state(bigint, integer)                TO authenticated;
GRANT  EXECUTE ON FUNCTION depots.set_scenario_paused(bigint, boolean)               TO authenticated;
GRANT  EXECUTE ON FUNCTION depots.trade_scenario(bigint, text, numeric, numeric)     TO authenticated;
GRANT  EXECUTE ON FUNCTION depots.abandon_scenario_run(bigint)                       TO authenticated;

REVOKE EXECUTE ON FUNCTION depots.scenario_run_day(bigint, timestamptz)                       FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.record_scenario_start(uuid, bigint, timestamptz)            FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.read_scenario_state(uuid, bigint, integer, timestamptz)     FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.record_scenario_pause(uuid, bigint, boolean, timestamptz)   FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.record_scenario_trade(uuid, bigint, text, numeric, numeric, timestamptz) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.record_scenario_abandon(uuid, bigint, timestamptz)          FROM PUBLIC;

-- Evaluation and rewards (2026-12-22_scenario_rewards.sql)
REVOKE EXECUTE ON FUNCTION depots.finish_scenario_run(bigint, bigint)                       FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.get_scenario_result(bigint)                               FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION depots.finish_scenario_run(bigint, bigint)                       TO authenticated;
GRANT  EXECUTE ON FUNCTION depots.get_scenario_result(bigint)                               TO authenticated;

REVOKE EXECUTE ON FUNCTION depots.evaluate_scenario_run(bigint)                             FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.record_scenario_finish(uuid, bigint, bigint, timestamptz) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION depots.read_scenario_result(uuid, bigint)                        FROM PUBLIC;
