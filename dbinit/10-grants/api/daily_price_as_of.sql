-- =============================================================================
-- GRANTs targeting api.daily_price_as_of (function)
-- -----------------------------------------------------------------------------
-- Called by api.rebuild_latest_prices (invoker) and price triggers.
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION api.daily_price_as_of(date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION api.daily_price_as_of(date) TO authenticated, service_worker;
