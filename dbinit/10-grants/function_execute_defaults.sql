-- =============================================================================
-- No PUBLIC EXECUTE on functions
-- -----------------------------------------------------------------------------
-- Postgres grants EXECUTE on every new function to PUBLIC, i.e. to every role
-- with USAGE on the schema, including service_role (which must reach only
-- users.create_space). Existing functions in api / depots / users lose PUBLIC
-- EXECUTE here (runs first in 10-grants; the per-object files then grant
-- EXECUTE to exactly the roles that need it).
--
-- No ALTER DEFAULT PRIVILEGES: per-schema defaults cannot revoke PUBLIC, and
-- the global one (FOR ROLE postgres) also strips PUBLIC from every other
-- function postgres creates (pg_temp test helpers, extension updates).
-- Instead every function file's grant file starts with
--     REVOKE EXECUTE ON FUNCTION ... FROM PUBLIC;
-- and verify_schema.sql fails on any PUBLIC-executable function in these
-- schemas. Functions called inside RLS policies, views (even owner-run ones)
-- and column defaults are checked with the caller's rights: grant those to
-- the reading roles; trigger functions and SECURITY DEFINER callees need no
-- client grant.
-- =============================================================================

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA api, depots, users FROM PUBLIC;
REVOKE EXECUTE ON ALL PROCEDURES IN SCHEMA api, depots, users FROM PUBLIC;
