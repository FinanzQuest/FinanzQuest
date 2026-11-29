-- =============================================================================
-- MIGRATION 2026-12-17: spaces (lifecycle, creation keys, service_role)
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-17_spaces_lifecycle.sql
--
-- Needs 2026-12-15_spaces_core.sql and 2026-12-16_spaces_scoping.sql.
--   - space writes through SECURITY DEFINER functions: users.join_space,
--     leave_space, remove_space_member, update_space_settings,
--     set_space_asset_list, rotate_space_invite, set_space_invite_enabled,
--     archive_space, my_space,
--     record_space_key, revoke_space_key (authenticated);
--     api.space_invite_info (anon + authenticated); internal helpers
--     users.set_user_space (moves membership + depots) and
--     users.normalize_email_domains
--   - role service_role (NOLOGIN NOINHERIT, no BYPASSRLS, member of
--     authenticator): the role PostgREST switches to for the service key;
--     only USAGE on schema users + EXECUTE users.create_space
--   - depot value leak fixed: depots.current_values / values (and so
--     aggregated_values, leaderboard) only return depots the reader may see
--     (new internal view depots.visible_depots); get_intraday_values returns
--     no rows for invisible depots (depots.is_depot_visible)
--   - no PUBLIC EXECUTE on functions in api / depots / users; explicit
--     grants to the roles that relied on PUBLIC (so service_role reaches only
--     create_space; verify_schema.sql guards new functions)
-- Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

-- role ------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOINHERIT NOLOGIN;
  END IF;
END
$$;
ALTER ROLE service_role NOINHERIT NOLOGIN NOBYPASSRLS;
ALTER ROLE service_role SET row_security = on;
GRANT service_role TO authenticator;
GRANT USAGE ON SCHEMA users TO service_role;

-- functions -------------------------------------------------------------------
\ir ../04-functions/users/normalize_email_domains.sql
\ir ../04-functions/users/set_user_space.sql
\ir ../04-functions/users/join_space.sql
\ir ../04-functions/users/leave_space.sql
\ir ../04-functions/users/remove_space_member.sql
\ir ../04-functions/users/update_space_settings.sql
\ir ../04-functions/users/set_space_asset_list.sql
\ir ../04-functions/users/rotate_space_invite.sql
\ir ../04-functions/users/set_space_invite_enabled.sql
\ir ../04-functions/users/archive_space.sql
\ir ../04-functions/users/my_space.sql
\ir ../04-functions/users/record_space_key.sql
\ir ../04-functions/users/revoke_space_key.sql
\ir ../04-functions/users/create_space.sql
\ir ../04-functions/api/space_invite_info.sql
\ir ../04-functions/depots/get_intraday_values.sql

-- views (same columns: CREATE OR REPLACE keeps dependants) ---------------------
\ir ../06-views/depots/visible_depots.sql
\ir ../06-views/depots/current_values.sql
\ir ../06-views/depots/values.sql
\ir ../06-views/depots/aggregated_values.sql

-- grants ----------------------------------------------------------------------
-- no PUBLIC EXECUTE; then explicit grants for the roles that relied on it
\ir ../10-grants/function_execute_defaults.sql
\ir ../10-grants/api/daily_price_as_of.sql
\ir ../10-grants/depots/change_budget.sql
\ir ../10-grants/depots/get_position_profits.sql
\ir ../10-grants/depots/is_depot_member.sql
\ir ../10-grants/depots/random_depot_name.sql
\ir ../10-grants/depots/sp_to_interval.sql
\ir ../10-grants/depots/sp_to_per_month.sql
\ir ../10-grants/depots/transaction_affects_commission.sql
\ir ../10-grants/depots/transaction_expense.sql
\ir ../10-grants/users/get_admin_overview.sql
\ir ../10-grants/users/get_all_profiles.sql
\ir ../10-grants/users/grant_role.sql
\ir ../10-grants/users/revoke_teacher.sql
\ir ../10-grants/users/public_space_id.sql
\ir ../10-grants/depots/visible_depots.sql
\ir ../10-grants/depots/get_intraday_values.sql
\ir ../10-grants/api/space_invite_info.sql
\ir ../10-grants/users/normalize_email_domains.sql
\ir ../10-grants/users/set_user_space.sql
\ir ../10-grants/users/join_space.sql
\ir ../10-grants/users/leave_space.sql
\ir ../10-grants/users/remove_space_member.sql
\ir ../10-grants/users/update_space_settings.sql
\ir ../10-grants/users/set_space_asset_list.sql
\ir ../10-grants/users/rotate_space_invite.sql
\ir ../10-grants/users/set_space_invite_enabled.sql
\ir ../10-grants/users/archive_space.sql
\ir ../10-grants/users/my_space.sql
\ir ../10-grants/users/record_space_key.sql
\ir ../10-grants/users/revoke_space_key.sql
\ir ../10-grants/users/create_space.sql

COMMIT;

-- PostgREST caches the schema: pick up the new functions
NOTIFY pgrst, 'reload schema';
