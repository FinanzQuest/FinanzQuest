-- =============================================================================
-- GRANTs targeting depots.get_transactions_with_position (function)
-- -----------------------------------------------------------------------------
-- Called by the frontend (transactions list). SECURITY INVOKER: RLS of the
-- caller's role limits the rows. No PUBLIC EXECUTE
-- (10-grants/function_execute_defaults.sql); anon has no depots of its own.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.get_transactions_with_position(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.get_transactions_with_position(bigint) TO authenticated;
