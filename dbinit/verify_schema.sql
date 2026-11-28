-- =============================================================================
-- verify_schema.sql — post-init schema smoke test
-- -----------------------------------------------------------------------------
-- Asserts that every object the manifest (manifest.txt) should create actually
-- exists in the database: extensions, schemas, types, tables, RLS flags,
-- views, materialized views, functions, procedures, triggers, sequences,
-- indexes, policies, roles, TimescaleDB jobs, plus a representative set of
-- GRANT/membership spot-checks and the seed load.
--
-- This file is NOT part of the manifest — it is a verification tool, run after
-- init (and after db-init completes), e.g.:
--
--     psql -d postgres -f dbinit/verify_schema.sql
--
-- Exit status: 0 when every check passes; non-zero when any check fails
-- (the DO block RAISEs, and ON_ERROR_STOP is set).
--
-- Known expected-failure documented in the script: depots.savings_plans has
-- RLS *disabled* (a pre-existing bug, flagged during the reorg). The test
-- asserts that current state; update this assertion when RLS is enabled there.
-- =============================================================================

\set ON_ERROR_STOP on
\echo 'verify_schema.sql: running checks...'

DO $$
DECLARE
  fails text[] := '{}';
  n     integer := 0;
  _     text;
BEGIN
  -- =========================================================================
  -- EXTENSIONS
  -- =========================================================================
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'timescaledb') THEN fails := fails || 'extension timescaledb'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm')      THEN fails := fails || 'extension pg_trgm';      END IF;

  -- =========================================================================
  -- SCHEMAS  (auth is created pre-GoTrue in 00-preauth; api/depots/users in 01-schema)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['api','depots','users','auth'] LOOP
    n := n + 1;
    IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = _) THEN fails := fails || ('schema ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- TYPES  (02-types/)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['public.assettype','public.priceprovider','public.detailsprovider','public.savingsperiod','depots.transactiontype','users.special_role','users.profile_ref'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_type t JOIN pg_namespace s ON s.oid = t.typnamespace
      WHERE (s.nspname || '.' || t.typname) = _ AND t.typtype IN ('e','c')
    ) THEN fails := fails || ('type ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- TABLES  (03-tables/)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['api.assets','api.asset_prices','api.asset_prices_intraday','api.latest_prices','api.funds','api.fund_holdings','api.fund_countries','api.asset_details','depots.depots','depots.transactions','depots.holdings','depots.daily_values','depots.savings_plans','depots.savings_plans_budget','users.special_roles'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
      WHERE (s.nspname || '.' || c.relname) = _ AND c.relkind = 'r'
    ) THEN fails := fails || ('table ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- ROW LEVEL SECURITY flags  (09-policies/ enable statements)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['api.assets','api.asset_prices','api.asset_prices_intraday','api.latest_prices','api.funds','api.fund_holdings','api.fund_countries','api.asset_details','depots.depots','depots.transactions','depots.holdings','depots.daily_values','depots.savings_plans','depots.savings_plans_budget','users.special_roles'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
      WHERE (s.nspname || '.' || c.relname) = _ AND c.relrowsecurity
    ) THEN fails := fails || ('rls enabled on ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- VIEWS  (06-views/)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['depots.current_values','depots.values','depots.aggregated_values','users.profile','users.admin_overview','depots.depot_overview','depots.savings_plans_budget_overview','depots.savings_plans_with_asset','depots.leaderboard'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
      WHERE (s.nspname || '.' || c.relname) = _ AND c.relkind = 'v'
    ) THEN fails := fails || ('view ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- MATERIALIZED VIEWS  (05-materialized-views/)
  -- NOTE: TimescaleDB continuous aggregates (api.asset_prices_weekly) show up
  -- as relkind 'v' in pg_class, so accept both 'm' and 'v' here. The dedicated
  -- continuous-aggregate catalog check below pins asset_prices_weekly as a real
  -- continuous aggregate.
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['api.asset_prices_weekly'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
      WHERE (s.nspname || '.' || c.relname) = _ AND c.relkind IN ('m','v')
    ) THEN fails := fails || ('materialized view ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- FUNCTIONS + PROCEDURES  (04-functions/)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['depots.transaction_expense','depots.transaction_affects_commission','depots.sp_to_per_month','depots.sp_to_interval','depots.get_position_profits','depots.get_transactions_with_position','depots.buy_asset','depots.sell_asset','depots.check_savings_budget','api.on_asset_prices_change','api.rebuild_latest_prices','api.daily_price_as_of','api.rollup_intraday','api.asset_performance','api.asset_moving_averages','api.find_assets','api.asset_facets','depots.get_intraday_values','users.is_superuser_session','depots.get_commission','depots.execute_savings_plans','depots.is_depot_member','depots.new_depot_for_user','depots.delete_own_depot','depots.rename_depot','users.on_auth_user_deleted','depots.random_depot_name','depots.change_budget','depots.grant_default_budget_trigger','depots.get_depot_overview','depots.grant_reward','depots.update_savings_plan','depots.upsert_savings_plan','depots.delete_savings_plan','depots.apply_ledger_delta','depots.rebuild_holdings','depots.rebuild_depot_values_for','depots.rebuild_depot_values','depots.on_transactions_change','api.search_assets','users.grant_role','users.grant_teacher','users.revoke_teacher','users.revoke_role','users.has_role','users.has_any_role','users.get_all_profiles','users.get_admin_overview','users.stats'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_proc p JOIN pg_namespace s ON s.oid = p.pronamespace
      WHERE (s.nspname || '.' || p.proname) = _ AND p.prokind = 'f'
    ) THEN fails := fails || ('function ' || _); END IF;
  END LOOP;
  -- procedure (not a function)
  n := n + 1;
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace s ON s.oid = p.pronamespace
    WHERE s.nspname = 'depots' AND p.proname = 'refresh_depot_values' AND p.prokind = 'p'
  ) THEN fails := fails || 'procedure depots.refresh_depot_values'; END IF;

  -- =========================================================================
  -- TRIGGERS  (07-triggers/)
  -- =========================================================================
  n := n + 1;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    WHERE t.tgname = 'grant_default_budget' AND NOT t.tgisinternal
      AND t.tgrelid = 'depots.depots'::regclass
  ) THEN fails := fails || 'trigger depots.grant_default_budget on depots.depots'; END IF;
  n := n + 1;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    WHERE t.tgname = 'on_auth_user_deleted' AND NOT t.tgisinternal
      AND t.tgrelid = 'auth.users'::regclass
  ) THEN fails := fails || 'trigger users.on_auth_user_deleted on auth.users'; END IF;
  FOREACH _ IN ARRAY ARRAY['transactions_ledger_insert','transactions_ledger_update','transactions_ledger_delete'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger t
      WHERE t.tgname = _ AND NOT t.tgisinternal
        AND t.tgrelid = 'depots.transactions'::regclass
    ) THEN fails := fails || ('trigger depots.' || _ || ' on depots.transactions'); END IF;
  END LOOP;

  n := n + 1;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    WHERE t.tgname = 'asset_prices_latest' AND NOT t.tgisinternal
      AND t.tgrelid = 'api.asset_prices'::regclass
  ) THEN fails := fails || 'trigger api.asset_prices_latest on api.asset_prices'; END IF;
  n := n + 1;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    WHERE t.tgname = 'asset_prices_intraday_latest' AND NOT t.tgisinternal
      AND t.tgrelid = 'api.asset_prices_intraday'::regclass
  ) THEN fails := fails || 'trigger api.asset_prices_intraday_latest on api.asset_prices_intraday'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM timescaledb_information.hypertables WHERE hypertable_schema = 'api' AND hypertable_name = 'asset_prices_intraday')
    THEN fails := fails || 'hypertable api.asset_prices_intraday'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM timescaledb_information.jobs WHERE proc_name = 'policy_retention' AND hypertable_name = 'asset_prices_intraday')
    THEN fails := fails || 'retention policy on api.asset_prices_intraday'; END IF;

  -- =========================================================================
  -- SEQUENCES  (identity sequences backing the *_id_seq GRANTs)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['api.assets_id_seq','depots.depots_id_seq','depots.transactions_id_seq','depots.savings_plans_id_seq'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
      WHERE (s.nspname || '.' || c.relname) = _ AND c.relkind = 'S'
    ) THEN fails := fails || ('sequence ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- INDEXES  (all explicitly-created indexes across 03-tables/ and 05-matviews/)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['api.idx_asset_symbol','api.assets_symbol_trgm_idx','api.assets_name_trgm_idx','api.assets_description_trgm_idx','api.idx_asset_prices_asset_tstamp','api.idx_asset_prices_intraday_asset_tstamp','depots.idx_transaction_assets_depot','depots.idx_transaction_asset','depots.idx_transaction_depot','depots.idx_transactions_depot_asset_date','depots.idx_savings_assets_depot','depots.idx_savings_asset','depots.idx_savings_depot','depots.idx_holdings_asset'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
      WHERE (s.nspname || '.' || c.relname) = _ AND c.relkind = 'i'
    ) THEN fails := fails || ('index ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- POLICIES  (09-policies/, one file per table — every policy name)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY[
    'api.assets|Anyone can read assets',
    'api.asset_prices|Anyone can read asset prices',
    'api.latest_prices|Anyone can read latest prices',
    'api.asset_prices_intraday|Anyone can read intraday prices',
    'api.funds|Anyone can read funds',
    'api.fund_holdings|Anyone can read fund_holdings',
    'api.fund_countries|Anyone can read fund_countries',
    'api.asset_details|Anyone can read asset_details',
    'depots.depots|Anyone can read depots',
    'depots.depots|auth_admin_insert',
    'depots.depots|Teachers can delete Depots',
    'depots.transactions|Users can read their depot transactions',
    'depots.transactions|Teachers can view all transactions',
    'depots.savings_plans|Users can read their depot savings plans',
    'depots.savings_plans|Teachers can view all savings plans entrys',
    'depots.savings_plans_budget|Users can read their budget',
    'depots.savings_plans_budget|Teachers can read all budgets',
    'depots.savings_plans_budget|Teachers can grant budget',
    'depots.savings_plans_budget|Teachers can update all budgets',
    'users.special_roles|Users can view own role',
    'users.special_roles|Admins can update roles',
    'users.special_roles|Admins can insert roles',
    'users.special_roles|Admins can delete roles',
    'users.special_roles|Teachers can view special roles'
  ] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = split_part(split_part(_, '|', 1), '.', 1)
        AND tablename  = split_part(split_part(_, '|', 1), '.', 2)
        AND policyname = split_part(_, '|', 2)
    ) THEN fails := fails || ('policy ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- ROLES  (00-preauth auth_admin + 08-roles/)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['auth_admin','anon','authenticated','authenticator','service_worker','view_refresher'] LOOP
    n := n + 1;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = _) THEN fails := fails || 'role ' || _; END IF;
  END LOOP;

  -- =========================================================================
  -- TIMESCALEDB JOBS  (12-jobs/ + policy bundled in 05-matview)
  -- =========================================================================
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM timescaledb_information.jobs WHERE proc_name = 'refresh_depot_values')
    THEN fails := fails || 'timescale job refresh_depot_values'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM timescaledb_information.continuous_aggregates WHERE view_name = 'asset_prices_weekly')
    THEN fails := fails || 'continuous aggregate api.asset_prices_weekly'; END IF;

  -- =========================================================================
  -- GRANT / MEMBERSHIP spot-checks  (08-roles/ + 10-grants/)
  -- =========================================================================
  n := n + 1;
  IF NOT has_schema_privilege('anon',            'api',    'USAGE') THEN fails := fails || 'grant USAGE schema api to anon'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('anon',            'depots', 'USAGE') THEN fails := fails || 'grant USAGE schema depots to anon'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('authenticated',   'api',    'USAGE') THEN fails := fails || 'grant USAGE schema api to authenticated'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('authenticated',   'depots', 'USAGE') THEN fails := fails || 'grant USAGE schema depots to authenticated'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('authenticated',   'users',  'USAGE') THEN fails := fails || 'grant USAGE schema users to authenticated'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('authenticator',   'depots', 'USAGE') THEN fails := fails || 'grant USAGE schema depots to authenticator'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('service_worker',  'api',    'USAGE') THEN fails := fails || 'grant USAGE schema api to service_worker'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('service_worker',  'depots', 'USAGE') THEN fails := fails || 'grant USAGE schema depots to service_worker'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('auth_admin',      'depots', 'USAGE') THEN fails := fails || 'grant USAGE schema depots to auth_admin'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('view_refresher',  'depots', 'USAGE') THEN fails := fails || 'grant USAGE schema depots to view_refresher'; END IF;
  n := n + 1;
  IF NOT has_schema_privilege('view_refresher',  'api',    'USAGE') THEN fails := fails || 'grant USAGE schema api to view_refresher'; END IF;

  n := n + 1;
  IF NOT has_table_privilege('service_worker',  'api.assets',            'SELECT,INSERT,UPDATE,DELETE') THEN fails := fails || 'grant CRUD api.assets to service_worker'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('service_worker',  'depots.depots',         'SELECT,INSERT,UPDATE,DELETE') THEN fails := fails || 'grant CRUD depots.depots to service_worker'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('service_worker',  'depots.transactions',   'SELECT,INSERT,UPDATE,DELETE') THEN fails := fails || 'grant CRUD depots.transactions to service_worker'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('authenticated',   'depots.depots',         'SELECT,DELETE')               THEN fails := fails || 'grant SELECT,DELETE depots.depots to authenticated'; END IF;
  n := n + 1;
  IF has_table_privilege('authenticated',       'depots.depots',         'INSERT') OR has_table_privilege('authenticated', 'depots.depots', 'UPDATE') THEN fails := fails || 'expected no INSERT/UPDATE on depots.depots for authenticated'; END IF;
  n := n + 1;
  IF has_table_privilege('authenticated',       'depots.transactions',   'INSERT') OR has_table_privilege('authenticated', 'depots.transactions', 'UPDATE') OR has_table_privilege('authenticated', 'depots.transactions', 'DELETE') THEN fails := fails || 'expected no writes on depots.transactions for authenticated'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('authenticated',   'api.latest_prices',     'SELECT')                     THEN fails := fails || 'grant SELECT api.latest_prices to authenticated'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('anon',            'api.asset_prices_intraday', 'SELECT')                 THEN fails := fails || 'grant SELECT api.asset_prices_intraday to anon'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('service_worker',  'api.asset_prices_intraday', 'SELECT,INSERT,UPDATE')   THEN fails := fails || 'grant write api.asset_prices_intraday to service_worker'; END IF;
  n := n + 1;
  IF NOT has_function_privilege('service_worker', 'api.rollup_intraday(date)', 'EXECUTE')              THEN fails := fails || 'grant EXECUTE api.rollup_intraday to service_worker'; END IF;
  n := n + 1;
  IF NOT has_function_privilege('authenticated', 'depots.get_intraday_values(bigint, timestamptz)', 'EXECUTE') THEN fails := fails || 'grant EXECUTE depots.get_intraday_values to authenticated'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace s ON s.oid = p.pronamespace WHERE s.nspname = 'depots' AND p.proname = 'run_savings_plans' AND p.prokind = 'p') THEN fails := fails || 'procedure depots.run_savings_plans'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM timescaledb_information.jobs WHERE proc_name = 'run_savings_plans') THEN fails := fails || 'timescale job run_savings_plans'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('authenticated',   'depots.savings_plans',  'SELECT')                     THEN fails := fails || 'grant SELECT depots.savings_plans to authenticated'; END IF;
  n := n + 1;
  IF has_table_privilege('authenticated',       'depots.savings_plans',  'INSERT')                     THEN fails := fails || 'expected no INSERT on depots.savings_plans for authenticated'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('authenticated',   'users.special_roles',   'SELECT')                     THEN fails := fails || 'grant SELECT users.special_roles to authenticated'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('anon',            'api.assets',            'SELECT')                     THEN fails := fails || 'grant SELECT api.assets to anon'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('anon',            'depots.depots',         'SELECT')                     THEN fails := fails || 'grant SELECT depots.depots to anon'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('authenticator',   'depots.depots',         'SELECT')                     THEN fails := fails || 'grant SELECT depots.depots to authenticator'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('auth_admin',      'depots.depots',         'INSERT')                     THEN fails := fails || 'grant INSERT depots.depots to auth_admin'; END IF;

  n := n + 1;
  IF NOT has_table_privilege('authenticated',   'depots.values',         'SELECT')                     THEN fails := fails || 'grant SELECT depots.values to authenticated'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('anon',            'depots.values',         'SELECT')                     THEN fails := fails || 'grant SELECT depots.values to anon'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('authenticated',   'depots.holdings',       'SELECT')                     THEN fails := fails || 'grant SELECT depots.holdings to authenticated'; END IF;
  n := n + 1;
  IF has_table_privilege('anon',                'depots.holdings',       'SELECT')                     THEN fails := fails || 'expected no SELECT on depots.holdings for anon'; END IF;
  n := n + 1;
  IF has_table_privilege('authenticated',       'depots.holdings',       'INSERT')                     THEN fails := fails || 'expected no INSERT on depots.holdings for authenticated'; END IF;
  n := n + 1;
  IF has_table_privilege('authenticated',       'depots.daily_values',   'SELECT')                     THEN fails := fails || 'expected no SELECT on depots.daily_values for authenticated (read via depots.values)'; END IF;
  n := n + 1;
  IF has_function_privilege('authenticated',    'depots.rebuild_depot_values(bigint, date)', 'EXECUTE') THEN fails := fails || 'expected no EXECUTE on depots.rebuild_depot_values for authenticated'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('authenticated',   'users.profile',         'SELECT')                     THEN fails := fails || 'grant SELECT users.profile to authenticated'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('anon',            'depots.leaderboard',    'SELECT')                     THEN fails := fails || 'grant SELECT depots.leaderboard to anon'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('authenticated',   'api.asset_prices_weekly','SELECT')                    THEN fails := fails || 'grant SELECT api.asset_prices_weekly to authenticated'; END IF;

  n := n + 1;
  IF NOT has_sequence_privilege('service_worker', 'depots.transactions_id_seq', 'USAGE') THEN fails := fails || 'grant USAGE depots.transactions_id_seq to service_worker'; END IF;

  n := n + 1;
  IF NOT has_function_privilege('authenticated', 'depots.buy_asset(bigint,bigint,numeric)', 'EXECUTE') THEN fails := fails || 'grant EXECUTE depots.buy_asset to authenticated'; END IF;
  n := n + 1;
  IF NOT has_function_privilege('anon', 'api.search_assets(text,text,integer)', 'EXECUTE') THEN fails := fails || 'grant EXECUTE api.search_assets to anon'; END IF;
  n := n + 1;
  IF NOT has_function_privilege('authenticated', 'users.has_any_role(users.special_role[])', 'EXECUTE') THEN fails := fails || 'grant EXECUTE users.has_any_role to authenticated'; END IF;
  n := n + 1;
  IF NOT has_function_privilege('authenticated', 'depots.new_depot_for_user(uuid, text)', 'EXECUTE') THEN fails := fails || 'grant EXECUTE depots.new_depot_for_user to authenticated'; END IF;
  n := n + 1;
  IF has_function_privilege('anon', 'depots.new_depot_for_user(uuid, text)', 'EXECUTE') THEN fails := fails || 'expected no EXECUTE on depots.new_depot_for_user for anon'; END IF;
  n := n + 1;
  IF NOT has_function_privilege('authenticated', 'depots.delete_own_depot(bigint)', 'EXECUTE') THEN fails := fails || 'grant EXECUTE depots.delete_own_depot to authenticated'; END IF;
  n := n + 1;
  IF has_function_privilege('anon', 'depots.delete_own_depot(bigint)', 'EXECUTE') THEN fails := fails || 'expected no EXECUTE on depots.delete_own_depot for anon'; END IF;
  n := n + 1;
  IF NOT has_function_privilege('authenticated', 'depots.rename_depot(bigint,text)', 'EXECUTE') THEN fails := fails || 'grant EXECUTE depots.rename_depot to authenticated'; END IF;
  n := n + 1;
  IF has_function_privilege('anon', 'depots.rename_depot(bigint,text)', 'EXECUTE') THEN fails := fails || 'expected no EXECUTE on depots.rename_depot for anon'; END IF;
  n := n + 1;
  IF has_function_privilege('anon', 'depots.buy_asset(bigint,bigint,numeric)', 'EXECUTE') THEN fails := fails || 'expected no EXECUTE on depots.buy_asset for anon'; END IF;

  n := n + 1;
  IF NOT has_database_privilege('authenticator', 'postgres', 'CONNECT') THEN fails := fails || 'grant CONNECT database postgres to authenticator'; END IF;
  n := n + 1;
  IF NOT has_database_privilege('service_worker', 'postgres', 'CONNECT') THEN fails := fails || 'grant CONNECT database postgres to service_worker'; END IF;
  n := n + 1;
  IF NOT has_database_privilege('auth_admin', 'postgres', 'CREATE') THEN fails := fails || 'grant CREATE database postgres to auth_admin'; END IF;

  n := n + 1;
  IF NOT pg_has_role('authenticator'::name, 'anon'::name, 'MEMBER')          THEN fails := fails || 'membership: anon granted to authenticator'; END IF;
  n := n + 1;
  IF NOT pg_has_role('authenticator'::name, 'authenticated'::name, 'MEMBER') THEN fails := fails || 'membership: authenticated granted to authenticator'; END IF;
  n := n + 1;
  IF NOT pg_has_role('authenticated'::name, 'view_refresher'::name, 'MEMBER') THEN fails := fails || 'membership: view_refresher granted to authenticated'; END IF;
  n := n + 1;
  IF NOT pg_has_role('service_worker'::name, 'view_refresher'::name, 'MEMBER') THEN fails := fails || 'membership: view_refresher granted to service_worker'; END IF;

  -- =========================================================================
  -- SECURITY DEFINER functions pin their search_path
  -- =========================================================================
  FOR _ IN
    SELECT p.oid::regprocedure::text FROM pg_proc p
    WHERE p.prosecdef
      AND p.pronamespace IN ('api'::regnamespace, 'depots'::regnamespace, 'users'::regnamespace)
      AND NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%')
  LOOP
    fails := fails || ('SECURITY DEFINER without search_path: ' || _);
  END LOOP;
  n := n + 1;

  -- =========================================================================
  -- SEED  (seed/assets.sql)
  -- =========================================================================
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM api.assets) THEN fails := fails || 'seed data (api.assets is empty)'; END IF;

  n := n + 1;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'depots' AND table_name = 'depots' AND column_name = 'name'
      AND is_nullable = 'NO' AND column_default LIKE '%random_depot_name%'
  ) THEN fails := fails || 'column depots.depots.name (NOT NULL, random default)'; END IF;

  n := n + 1;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'api' AND table_name = 'assets' AND column_name = 'price_provider'
      AND udt_name = 'priceprovider' AND is_nullable = 'YES'
  ) THEN fails := fails || 'column api.assets.price_provider (PriceProvider, nullable)'; END IF;

  n := n + 1;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'api' AND table_name = 'assets' AND column_name = 'details_provider'
      AND udt_name = 'detailsprovider' AND is_nullable = 'YES'
  ) THEN fails := fails || 'column api.assets.details_provider (DetailsProvider, nullable)'; END IF;

  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM api.assets WHERE fund_id IS NOT NULL) THEN fails := fails || 'seed data (no listing linked to api.funds)'; END IF;

  n := n + 1;
  IF NOT has_function_privilege('anon', 'api.asset_performance(bigint)', 'EXECUTE') THEN fails := fails || 'grant EXECUTE api.asset_performance to anon'; END IF;
  n := n + 1;
  IF has_table_privilege('service_worker', 'api.funds', 'INSERT') OR NOT has_column_privilege('service_worker', 'api.funds', 'fund_size', 'UPDATE')
  THEN fails := fails || 'api.funds: service_worker may only update the fetched columns'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('service_worker', 'api.fund_countries', 'SELECT,INSERT,UPDATE,DELETE') THEN fails := fails || 'grant CRUD api.fund_countries to service_worker'; END IF;

  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_matviews WHERE schemaname = 'api' AND matviewname = 'asset_stats')
    THEN fails := fails || 'materialized view api.asset_stats'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'api' AND indexname = 'asset_stats_asset_id_idx')
    THEN fails := fails || 'unique index api.asset_stats_asset_id_idx (needed for REFRESH CONCURRENTLY)'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM timescaledb_information.jobs WHERE proc_schema = 'api' AND proc_name = 'refresh_asset_stats')
    THEN fails := fails || 'job api.refresh_asset_stats'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('anon', 'api.asset_stats', 'SELECT') THEN fails := fails || 'grant SELECT api.asset_stats to anon'; END IF;
  n := n + 1;
  IF NOT has_function_privilege('anon', 'api.find_assets(text, assettype[], text[], text[], text[], text[], text, text, boolean, integer, integer)', 'EXECUTE')
    THEN fails := fails || 'grant EXECUTE api.find_assets to anon'; END IF;

  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'api' AND viewname = 'fund_holdings_linked')
    THEN fails := fails || 'view api.fund_holdings_linked'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('anon', 'api.fund_holdings_linked', 'SELECT') THEN fails := fails || 'grant SELECT api.fund_holdings_linked to anon'; END IF;

  -- =========================================================================
  -- TUTORIAL PROGRESS  (2026-12-05_tutorial_progress.sql)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['users.tutorial_paths','users.tutorial_path_requires','users.tutorial_lessons',
                           'users.lesson_progress','users.lesson_attempts','users.learner_stats'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
      WHERE (s.nspname || '.' || c.relname) = _ AND c.relkind = 'r' AND c.relrowsecurity
    ) THEN fails := fails || ('table with RLS ' || _); END IF;
    n := n + 1;
    IF NOT has_table_privilege('authenticated', _, 'SELECT')
       OR has_table_privilege('authenticated', _, 'INSERT')
       OR has_table_privilege('authenticated', _, 'UPDATE')
       OR has_table_privilege('authenticated', _, 'DELETE')
    THEN fails := fails || ('authenticated SELECT-only on ' || _); END IF;
    n := n + 1;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname || '.' || tablename = _ AND cmd = 'SELECT')
       OR EXISTS (SELECT 1 FROM pg_policies WHERE schemaname || '.' || tablename = _ AND cmd <> 'SELECT')
    THEN fails := fails || ('only SELECT policies on ' || _); END IF;
  END LOOP;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid = 'users.learner_overview'::regclass AND relkind = 'v'
                 AND 'security_invoker=true' = ANY (reloptions))
    THEN fails := fails || 'view users.learner_overview (security_invoker)'; END IF;
  n := n + 1;
  IF NOT has_table_privilege('authenticated', 'users.learner_overview', 'SELECT')
    THEN fails := fails || 'grant SELECT users.learner_overview to authenticated'; END IF;
  FOREACH _ IN ARRAY ARRAY['users.can_view_learner(uuid)','users.start_lesson(text)','users.complete_lesson(text,bigint,numeric,bigint)',
                           'users.tutorial_class_overview()','users.tutorial_class_lessons(uuid)'] LOOP
    n := n + 1;
    IF NOT has_function_privilege('authenticated', _, 'EXECUTE') OR has_function_privilege('anon', _, 'EXECUTE')
      THEN fails := fails || ('EXECUTE for authenticated only: ' || _); END IF;
    n := n + 1;
    IF NOT (SELECT prosecdef FROM pg_proc WHERE oid = _::regprocedure)
      THEN fails := fails || ('SECURITY DEFINER: ' || _); END IF;
  END LOOP;
  FOREACH _ IN ARRAY ARRAY['users.is_lesson_unlocked(uuid,text)','users.record_lesson_start(uuid,text,timestamptz)',
                           'users.record_lesson_completion(uuid,text,bigint,numeric,bigint,timestamptz)'] LOOP
    n := n + 1;
    IF has_function_privilege('authenticated', _, 'EXECUTE') OR has_function_privilege('anon', _, 'EXECUTE')
      THEN fails := fails || ('expected no client EXECUTE on internal ' || _); END IF;
  END LOOP;
  FOREACH _ IN ARRAY ARRAY['users.idx_lesson_progress_reward_transaction','users.idx_lesson_progress_reward_depot'] LOOP
    n := n + 1;
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname || '.' || indexname = _) THEN fails := fails || ('index ' || _); END IF;
  END LOOP;
  n := n + 1;
  IF (SELECT count(*) FROM users.tutorial_lessons) < 33 OR NOT EXISTS (
       SELECT 1 FROM users.tutorial_path_requires WHERE path_id = 'portfolio' AND requires_path_id = 'anleihen')
    THEN fails := fails || 'seed data (seed/tutorial_catalog.sql)'; END IF;

  -- =========================================================================
  -- INACTIVE ACCOUNT CLEANUP  (2026-12-14_inactive_account_cleanup.sql)
  -- =========================================================================
  n := n + 1;
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
    WHERE s.nspname = 'users' AND c.relname = 'inactivity_warnings' AND c.relkind = 'r' AND c.relrowsecurity
  ) THEN fails := fails || 'table with RLS users.inactivity_warnings'; END IF;
  n := n + 1;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'users' AND tablename = 'inactivity_warnings')
     OR has_table_privilege('authenticated', 'users.inactivity_warnings', 'SELECT')
     OR has_table_privilege('anon', 'users.inactivity_warnings', 'SELECT')
  THEN fails := fails || 'users.inactivity_warnings: no policies, no client grants'; END IF;
  FOREACH _ IN ARRAY ARRAY['users.last_activity(uuid)','users.pending_inactivity_warnings()','users.mark_inactivity_warned(uuid)'] LOOP
    n := n + 1;
    IF NOT (SELECT prosecdef FROM pg_proc WHERE oid = _::regprocedure)
      THEN fails := fails || ('SECURITY DEFINER: ' || _); END IF;
    n := n + 1;
    IF has_function_privilege('authenticated', _, 'EXECUTE') OR has_function_privilege('anon', _, 'EXECUTE')
      THEN fails := fails || ('expected no client EXECUTE on ' || _); END IF;
  END LOOP;
  FOREACH _ IN ARRAY ARRAY['users.pending_inactivity_warnings()','users.mark_inactivity_warned(uuid)'] LOOP
    n := n + 1;
    IF NOT has_function_privilege('service_worker', _, 'EXECUTE')
      THEN fails := fails || ('grant EXECUTE ' || _ || ' to service_worker'); END IF;
  END LOOP;
  n := n + 1;
  IF NOT has_schema_privilege('service_worker', 'users', 'USAGE') THEN fails := fails || 'grant USAGE schema users to service_worker'; END IF;
  n := n + 1;
  IF has_function_privilege('authenticated', 'users.cleanup_inactive(int, jsonb)', 'EXECUTE')
     OR has_function_privilege('anon', 'users.cleanup_inactive(int, jsonb)', 'EXECUTE')
    THEN fails := fails || 'expected no client EXECUTE on users.cleanup_inactive'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM timescaledb_information.jobs WHERE proc_schema = 'users' AND proc_name = 'cleanup_inactive')
    THEN fails := fails || 'timescale job users.cleanup_inactive'; END IF;

  -- =========================================================================
  -- SCENARIOS  (2026-12-20_scenarios.sql)
  -- =========================================================================
  FOREACH _ IN ARRAY ARRAY['depots.scenarios','depots.scenario_days','depots.scenario_rules','depots.scenario_events',
                           'depots.scenario_runs','depots.scenario_trades','depots.scenario_rewards'] LOOP
    n := n + 1;
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
      WHERE (s.nspname || '.' || c.relname) = _ AND c.relkind = 'r' AND c.relrowsecurity
    ) THEN fails := fails || ('table with RLS ' || _); END IF;
    n := n + 1;
    IF NOT has_table_privilege('authenticated', _, 'SELECT') OR has_table_privilege('anon', _, 'SELECT')
      THEN fails := fails || ('SELECT for authenticated only on ' || _); END IF;
  END LOOP;
  -- run tables (and the day snapshot) are read-only for clients
  FOREACH _ IN ARRAY ARRAY['depots.scenario_days','depots.scenario_runs','depots.scenario_trades','depots.scenario_rewards'] LOOP
    n := n + 1;
    IF has_table_privilege('authenticated', _, 'INSERT') OR has_table_privilege('authenticated', _, 'UPDATE')
       OR has_table_privilege('authenticated', _, 'DELETE')
    THEN fails := fails || ('authenticated SELECT-only on ' || _); END IF;
  END LOOP;
  FOREACH _ IN ARRAY ARRAY['depots.scenario_runs','depots.scenario_trades','depots.scenario_rewards'] LOOP
    n := n + 1;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname || '.' || tablename = _ AND cmd = 'SELECT')
       OR EXISTS (SELECT 1 FROM pg_policies WHERE schemaname || '.' || tablename = _ AND cmd <> 'SELECT')
    THEN fails := fails || ('only SELECT policies on ' || _); END IF;
  END LOOP;
  FOREACH _ IN ARRAY ARRAY['depots.scenarios_guard','depots.scenario_rules_guard'] LOOP
    n := n + 1;
    IF NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace s ON s.oid = p.pronamespace
                   WHERE (s.nspname || '.' || p.proname) = _) THEN fails := fails || ('function ' || _); END IF;
  END LOOP;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'depots.scenarios'::regclass AND tgname = 'scenarios_guard' AND NOT tgisinternal)
     OR NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'depots.scenario_rules'::regclass AND tgname = 'scenario_rules_guard' AND NOT tgisinternal)
    THEN fails := fails || 'scenario guard triggers'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'depots' AND tablename = 'scenario_runs' AND policyname = 'Admins read scenario_runs')
    THEN fails := fails || 'policy Admins read scenario_runs'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'depots' AND indexname = 'uq_scenario_runs_running')
    THEN fails := fails || 'index depots.uq_scenario_runs_running'; END IF;
  n := n + 1;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'depots.scenarios'::regclass
                 AND conname = 'scenarios_min_bonus_score_check' AND pg_get_constraintdef(oid) LIKE '%min_bonus_score > (0)::numeric%')
    THEN fails := fails || 'check min_bonus_score > 0'; END IF;
  -- client RPCs: EXECUTE for authenticated only, SECURITY DEFINER
  FOREACH _ IN ARRAY ARRAY['depots.publish_scenario(bigint)','depots.save_scenario(jsonb,jsonb,jsonb)','depots.start_scenario_run(bigint)',
                           'depots.get_scenario_state(bigint,integer)','depots.set_scenario_paused(bigint,boolean)',
                           'depots.trade_scenario(bigint,text,numeric,numeric)','depots.abandon_scenario_run(bigint)',
                           'depots.finish_scenario_run(bigint,bigint)','depots.get_scenario_result(bigint)',
                           'depots.scenario_run_counts()'] LOOP
    n := n + 1;
    IF NOT has_function_privilege('authenticated', _, 'EXECUTE') OR has_function_privilege('anon', _, 'EXECUTE')
      THEN fails := fails || ('EXECUTE for authenticated only: ' || _); END IF;
    n := n + 1;
    IF NOT (SELECT prosecdef FROM pg_proc WHERE oid = _::regprocedure)
      THEN fails := fails || ('SECURITY DEFINER: ' || _); END IF;
  END LOOP;
  -- internal workers / helper: no client EXECUTE
  FOREACH _ IN ARRAY ARRAY['depots.scenario_run_day(bigint,timestamptz)','depots.record_scenario_start(uuid,bigint,timestamptz)',
                           'depots.read_scenario_state(uuid,bigint,integer,timestamptz)',
                           'depots.record_scenario_pause(uuid,bigint,boolean,timestamptz)',
                           'depots.record_scenario_trade(uuid,bigint,text,numeric,numeric,timestamptz)',
                           'depots.record_scenario_abandon(uuid,bigint,timestamptz)',
                           'depots.evaluate_scenario_run(bigint)','depots.record_scenario_finish(uuid,bigint,bigint,timestamptz)',
                           'depots.read_scenario_result(uuid,bigint)'] LOOP
    n := n + 1;
    IF has_function_privilege('authenticated', _, 'EXECUTE') OR has_function_privilege('anon', _, 'EXECUTE')
      THEN fails := fails || ('expected no client EXECUTE on internal ' || _); END IF;
  END LOOP;

  -- =========================================================================
  -- RESULT
  -- =========================================================================
  IF cardinality(fails) > 0 THEN
    RAISE EXCEPTION 'FAIL: % of % checks failed:%', cardinality(fails), n, E'\n  - ' || array_to_string(fails, E'\n  - ');
  ELSE
    RAISE NOTICE 'PASS: all % checks passed', n;
  END IF;
END
$$;

\echo 'verify_schema.sql: done (PASS)'
