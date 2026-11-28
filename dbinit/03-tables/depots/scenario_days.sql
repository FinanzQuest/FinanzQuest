-- =============================================================================
-- depots.scenario_days
-- Depends on: depots.scenarios
-- -----------------------------------------------------------------------------
-- Price snapshot of a scenario (one row per trading day, day_index 0..n-1),
-- copied from api.asset_prices by depots.publish_scenario so later price
-- corrections cannot change a published scenario. Written only by that
-- function; admins may read it.
-- =============================================================================

CREATE TABLE IF NOT EXISTS depots.scenario_days (
  scenario_id bigint  NOT NULL REFERENCES depots.scenarios (id) ON DELETE CASCADE,
  day_index   integer NOT NULL CHECK (day_index >= 0),
  tstamp      date    NOT NULL,
  close       numeric NOT NULL CHECK (close > 0),
  CONSTRAINT scenario_days_pkey PRIMARY KEY (scenario_id, day_index),
  CONSTRAINT scenario_days_tstamp_key UNIQUE (scenario_id, tstamp)
);
