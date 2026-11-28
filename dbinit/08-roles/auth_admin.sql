-- =============================================================================
-- Role: auth_admin — later grants only
-- -----------------------------------------------------------------------------
-- The role definition + bootstrap grants (GRANT CREATE ON DATABASE,
-- ALTER USER ... SET search_path) live in 00-preauth/01_auth_admin.sql and
-- are NOT duplicated here. This file holds only the grants issued after
-- GoTrue has started (formerly in postauth.sql).
-- Also see 10-grants/ for object-specific grants to this role.
--
-- The GoTrue fork may INSERT into depots.depots (INSERT grant + the
-- "auth_admin_insert" policy are kept). That insert evaluates the column
-- defaults depots.random_depot_name() and users.public_space_id() with
-- auth_admin's rights: USAGE on schemas depots and users plus EXECUTE on those
-- two functions (10-grants/depots/random_depot_name.sql,
-- 10-grants/users/public_space_id.sql). USAGE on users exposes nothing else:
-- no PUBLIC EXECUTE on functions, and no table grants for auth_admin there.
-- =============================================================================

GRANT USAGE ON SCHEMA depots TO auth_admin;
GRANT USAGE ON SCHEMA users TO auth_admin;
