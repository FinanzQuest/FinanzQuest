-- =============================================================================
-- depots.values
-- Depends on: depots.daily_values (03-tables/depots/),
--             depots.current_values (06-views/depots/current_values.sql),
--             depots.visible_depots (06-views/depots/visible_depots.sql)
-- -----------------------------------------------------------------------------
-- One row per depot per day: the stored closed days plus the live row for
-- today. Trades, rewards and new prices show up immediately.
-- Runs with the owner's rights, limited to the depots the reader may see
-- (depots.visible_depots; current_values is filtered the same way).
-- security_barrier: callers' non-leakproof quals run after that filter.
-- =============================================================================

CREATE OR REPLACE VIEW depots.values
WITH (security_barrier = true) AS
SELECT dv.depot_id, dv.tstamp, dv.value, dv.cash, dv.profit_from_start, dv.assets
FROM depots.daily_values dv
WHERE dv.depot_id IN (SELECT v.id FROM depots.visible_depots v)
UNION ALL
SELECT depot_id, tstamp, value, cash, profit_from_start, assets
FROM depots.current_values;
