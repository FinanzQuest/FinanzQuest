-- =============================================================================
-- GRANTs targeting users.current_space_id (function)
-- -----------------------------------------------------------------------------
-- anon too: functions inside a view are executed with the reader's privileges,
-- and depots.leaderboard (read by anon) calls it; for anon it yields the
-- public space. anon has no USAGE on schema users, so it cannot call it
-- directly through PostgREST.
-- =============================================================================
REVOKE EXECUTE ON FUNCTION users.current_space_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION users.current_space_id() TO anon, authenticated;
