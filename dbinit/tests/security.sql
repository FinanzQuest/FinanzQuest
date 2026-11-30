-- =============================================================================
-- tests/security.sql — what a logged-in student can and cannot do
-- -----------------------------------------------------------------------------
-- Every write path a client has, tried as the client (role authenticated with
-- JWT claims, as PostgREST runs it): direct table writes must fail, the RPCs
-- must check membership / roles / budget, and trades must keep the ledger,
-- depots.cash and holdings consistent.
--
-- One transaction, ROLLs BACK. Needs seeded api.assets ids 1 and 2.
--
--     psql -d postgres -f dbinit/tests/security.sql
-- =============================================================================

\set ON_ERROR_STOP on
\set QUIET on
\o /dev/null
BEGIN;

CREATE FUNCTION pg_temp.check(ok boolean, label text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS NOT TRUE THEN RAISE EXCEPTION 'FAIL: %', label; END IF;
  RAISE NOTICE 'PASS: %', label;
END $$;

-- TRUE if the statement raises (any error, incl. permission denied / RLS).
CREATE FUNCTION pg_temp.raises(p_sql text) RETURNS boolean
LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RETURN false;
EXCEPTION WHEN OTHERS THEN
  RETURN true;
END $$;

-- run p_sql as the given user (authenticated role + JWT claims)
CREATE FUNCTION pg_temp.as_user(p_uid uuid, p_sql text) RETURNS boolean
LANGUAGE plpgsql AS $$
DECLARE v boolean;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  v := pg_temp.raises(p_sql);
  EXECUTE 'RESET ROLE';
  RETURN v;
END $$;

-- ---------------------------------------------------------------------------
-- Fixture: space 992001 with a student (owns 991001), another student
-- (991002) and its space admin t (the former teacher; not a member).
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (id) VALUES
  ('bbbbbbbb-0000-0000-0000-000000000001'),
  ('bbbbbbbb-0000-0000-0000-000000000002'),
  ('bbbbbbbb-0000-0000-0000-00000000000f');
INSERT INTO users.spaces (id, name) OVERRIDING SYSTEM VALUE VALUES (992001, 'Klasse Security');
INSERT INTO users.space_memberships (user_id, space_id) VALUES
  ('bbbbbbbb-0000-0000-0000-000000000001', 992001),
  ('bbbbbbbb-0000-0000-0000-000000000002', 992001);
INSERT INTO users.space_admins (space_id, user_id, is_owner) VALUES (992001, 'bbbbbbbb-0000-0000-0000-00000000000f', true);

INSERT INTO api.asset_prices (asset_id, tstamp, open, close) VALUES
  (1, CURRENT_DATE - 1, 0, 80), (2, CURRENT_DATE - 1, 0, 25)
ON CONFLICT (asset_id, tstamp) DO UPDATE SET close = EXCLUDED.close;
-- make sure these are the newest prices for the test
DELETE FROM api.asset_prices WHERE asset_id IN (1, 2) AND tstamp >= CURRENT_DATE;
SELECT api.rebuild_latest_prices();

INSERT INTO depots.depots (id, created, cash, cash_start, users, space_id) OVERRIDING SYSTEM VALUE VALUES
  (991001, now(), 10000, 10000, '{bbbbbbbb-0000-0000-0000-000000000001}', 992001),
  (991002, now(), 10000, 10000, '{bbbbbbbb-0000-0000-0000-000000000002}', 992001);
-- (the depot insert trigger granted the default monthly budget, 200)

\set s1 '''bbbbbbbb-0000-0000-0000-000000000001'''
\set s2 '''bbbbbbbb-0000-0000-0000-000000000002'''
\set t  '''bbbbbbbb-0000-0000-0000-00000000000f'''


-- ---------------------------------------------------------------------------
-- The ledger and depot money are not directly writable.
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$INSERT INTO depots.transactions (depot_id, asset_id, amount, price, commission, type)
    VALUES (991001, 1, 1000, 0.01, 0, 'user')$$), 'student cannot insert a transaction at any price');
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$INSERT INTO depots.transactions (depot_id, asset_id, amount, price, commission, type)
    VALUES (991001, NULL, 1000000, NULL, 0, 'movement')$$), 'student cannot insert a cash movement');
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$UPDATE depots.depots SET cash = 1e9, cash_start = 1e9 WHERE id = 991001$$), 'student cannot update depot cash');
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$INSERT INTO depots.depots (created, cash, cash_start, users)
    VALUES (now(), 1e9, 1e9, '{bbbbbbbb-0000-0000-0000-000000000001}')$$), 'student cannot insert a rich depot');
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$DELETE FROM depots.depots WHERE id = 991002$$) OR EXISTS (SELECT 1 FROM depots.depots WHERE id = 991002),
  'student cannot delete another depot');
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$INSERT INTO depots.savings_plans (depot_id, asset_id, worth, period, created, last_changed, created_by)
    VALUES (991001, 1, 1e6, 'daily', now(), now(), 'bbbbbbbb-0000-0000-0000-000000000001')$$),
  'student cannot insert a savings plan directly (bypassing the budget)');

-- ---------------------------------------------------------------------------
-- Role escalation through SECURITY DEFINER functions.
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$SELECT users.grant_teacher('bbbbbbbb-0000-0000-0000-000000000001')$$), 'student cannot make themselves teacher');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM users.special_roles WHERE user_id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  '... and has no role afterwards');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT * FROM users.admin_overview$$), 'student cannot read admin_overview (emails)');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT * FROM users.stats(NULL)$$)
                 AND pg_temp.as_user(:s1, $$SELECT * FROM users.stats(992001)$$), 'student cannot read stats');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT * FROM depots.depot_overview$$), 'student cannot read depot_overview');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.grant_reward(991001, 1000000)$$), 'student cannot grant themselves a reward');
SELECT pg_temp.check(NOT pg_temp.as_user(:t, $$SELECT * FROM users.admin_overview$$), 'space admin can read admin_overview');
SELECT pg_temp.check(NOT pg_temp.as_user(:t, $$SELECT * FROM users.stats(992001)$$)
                 AND pg_temp.as_user(:t, $$SELECT * FROM users.stats(NULL)$$),
  'space admin can read their space''s stats, not the platform''s');
SELECT pg_temp.check(NOT pg_temp.as_user(:t, $$SELECT depots.grant_reward(991002, 50)$$), 'space admin can grant a reward');
SELECT pg_temp.check((SELECT cash FROM depots.depots WHERE id = 991002) = 10050, 'reward lands in depots.cash');

-- The legacy teacher role functions: platform admins only.
INSERT INTO auth.users (id) VALUES ('bbbbbbbb-0000-0000-0000-0000000000aa'), ('bbbbbbbb-0000-0000-0000-0000000000ab'),
  ('bbbbbbbb-0000-0000-0000-0000000000ac');  -- ac: a student without a depot
INSERT INTO users.special_roles (user_id, user_role) VALUES
  ('bbbbbbbb-0000-0000-0000-0000000000aa', 'admin'), ('bbbbbbbb-0000-0000-0000-0000000000aa', 'teacher'),
  ('bbbbbbbb-0000-0000-0000-0000000000ab', 'admin');
SELECT pg_temp.check(pg_temp.as_user(:t,
  $$SELECT users.revoke_teacher('bbbbbbbb-0000-0000-0000-0000000000aa')$$), 'space admin cannot revoke an admin''s teacher role');
SELECT pg_temp.check(pg_temp.as_user(:t,
  $$SELECT users.grant_teacher('bbbbbbbb-0000-0000-0000-0000000000ac')$$), 'space admin cannot grant the teacher role');
SELECT pg_temp.check(NOT pg_temp.as_user('bbbbbbbb-0000-0000-0000-0000000000aa',
  $$SELECT users.grant_teacher('bbbbbbbb-0000-0000-0000-0000000000ab')$$), 'admin can change an admin''s roles');
SELECT pg_temp.check(NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname IN ('api', 'depots', 'users')
      AND (coalesce(qual, '') || coalesce(with_check, '')) ~ 'teacher')
  AND NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname IN ('api', 'depots', 'users')
      AND p.prosrc ~ 'has_(any_)?role\([^)]*teacher'),
  'no policy or function checks the retired teacher role');

-- ---------------------------------------------------------------------------
-- Depot creation.
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$SELECT depots.new_depot_for_user('bbbbbbbb-0000-0000-0000-000000000002')$$), 'student cannot create a depot for someone else');
SELECT pg_temp.check(NOT pg_temp.as_user(:s1,
  $$SELECT depots.new_depot_for_user('bbbbbbbb-0000-0000-0000-000000000001')$$), 'student can create their own depot');
SELECT pg_temp.check(NOT pg_temp.as_user(:s1,
  $$SELECT depots.new_depot_for_user('bbbbbbbb-0000-0000-0000-000000000001', '  Mein Sparschwein  ')$$), 'student can name a new depot');
SELECT pg_temp.check(EXISTS (SELECT 1 FROM depots.depots WHERE name = 'Mein Sparschwein'
                             AND users = '{bbbbbbbb-0000-0000-0000-000000000001}'), '... stored trimmed');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM depots.depots WHERE btrim(name) = '' OR name ~ '^[0-9]+$'),
  'every depot has a (non-numeric) name');
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$SELECT depots.new_depot_for_user('bbbbbbbb-0000-0000-0000-000000000001', repeat('x', 41))$$), 'depot names are at most 40 characters');
SELECT pg_temp.check(
  (SELECT bool_and(cash_start = 50000 AND cash = 50000) FROM depots.depots
   WHERE users = '{bbbbbbbb-0000-0000-0000-000000000001}' AND id <> 991001),
  '... with the standard starting cash');
SELECT pg_temp.check(NOT has_function_privilege('anon', 'depots.new_depot_for_user(uuid, text)', 'EXECUTE'),
  'anon cannot create depots');

-- create_first_depot: idempotent, one depot per user even when called twice.
INSERT INTO auth.users (id) VALUES ('bbbbbbbb-0000-0000-0000-0000000000a1');
SELECT pg_temp.check(NOT pg_temp.as_user('bbbbbbbb-0000-0000-0000-0000000000a1',
  $$SELECT depots.create_first_depot('Erstes')$$), 'create_first_depot creates the first depot');
SELECT pg_temp.check(NOT pg_temp.as_user('bbbbbbbb-0000-0000-0000-0000000000a1',
  $$SELECT depots.create_first_depot('Zweites')$$), 'create_first_depot can be repeated');
SELECT pg_temp.check((SELECT count(*) = 1 AND bool_and(name = 'Erstes') FROM depots.depots
                      WHERE users = '{bbbbbbbb-0000-0000-0000-0000000000a1}'),
  '... and the repeat returns the existing depot instead of creating another');
SELECT pg_temp.check(NOT has_function_privilege('anon', 'depots.create_first_depot(text)', 'EXECUTE')
                 AND has_function_privilege('authenticated', 'depots.create_first_depot(text)', 'EXECUTE'),
  'create_first_depot: authenticated only');

-- ---------------------------------------------------------------------------
-- Trading.
-- ---------------------------------------------------------------------------
-- Assets are unlocked by tutorial paths: without them, buying and new
-- savings plans are rejected (details: tests/tutorial.sql).
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.buy_asset(1, 991001, 100)$$), 'buying needs the asset''s tutorial path');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.upsert_savings_plan(991001, 1, 10, 'monthly')$$), 'a savings plan needs the asset''s tutorial path');
-- both students pass every path from here on
INSERT INTO users.lesson_progress (user_id, lesson_id, first_completed_at, last_completed_at, best_score, mastery)
SELECT u, l.id, now(), now(), 1, 1
FROM users.tutorial_lessons l,
     (VALUES ('bbbbbbbb-0000-0000-0000-000000000001'::uuid), ('bbbbbbbb-0000-0000-0000-000000000002'::uuid)) AS t(u)
WHERE l.path_id IN ('grundlagen', 'aktien', 'krypto', 'rohstoffe') AND NOT l.id LIKE '%-vertiefung.%';

SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.buy_asset(1, 991002, 100)$$), 'student cannot buy in another depot');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.buy_asset(1, 991001, -100)$$), 'negative buy rejected');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.sell_asset(1, 991001, -100)$$), 'negative sell rejected');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.buy_asset(1, 991001, 10000)$$), 'buy above cash - commission rejected');
SELECT pg_temp.check(NOT pg_temp.as_user(:s1, $$SELECT depots.buy_asset(1, 991001, 800)$$), 'buy within cash works');
SELECT pg_temp.check(
  (SELECT amount = 10 AND price = 80 AND user_id = 'bbbbbbbb-0000-0000-0000-000000000001'
   FROM depots.transactions WHERE depot_id = 991001),
  'buy logs amount = worth / latest price and the buyer');
SELECT pg_temp.check((SELECT cash FROM depots.depots WHERE id = 991001) = 10000 - 800 - current_setting('config.commission')::numeric,
  'buy: depots.cash is exact');
SELECT pg_temp.check(pg_temp.as_user(:s2, $$SELECT depots.sell_asset(1, 991001, 100)$$), 'student cannot sell from another depot');
SELECT pg_temp.check(NOT pg_temp.as_user(:s1, $$SELECT depots.sell_asset(1, 991001, 1000000)$$), 'selling more than held sells the position');
SELECT pg_temp.check((SELECT amount FROM depots.holdings WHERE depot_id = 991001 AND asset_id = 1) = 0,
  'full sell leaves exactly zero');
SELECT pg_temp.check((SELECT cash FROM depots.depots WHERE id = 991001) = 10000 - 2 * current_setting('config.commission')::numeric,
  'round trip at the same price costs exactly two commissions');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.sell_asset(1, 991001, 10)$$), 'selling an empty position is rejected');

-- ---------------------------------------------------------------------------
-- Savings plans: membership and budget (default 200 / month).
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.as_user(:s2, $$SELECT depots.upsert_savings_plan(991001, 1, 10, 'monthly')$$),
  'student cannot create a plan in another depot');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.upsert_savings_plan(991001, 1, 1000, 'monthly')$$),
  'plan above the monthly budget rejected');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.upsert_savings_plan(991001, 1, 10, 'daily')$$),
  'daily plan is checked per month (10 * 365/12 > 200)');
SELECT pg_temp.check(NOT pg_temp.as_user(:s1, $$SELECT depots.upsert_savings_plan(991001, 1, 150, 'monthly')$$),
  'plan within budget works');
SELECT pg_temp.check(NOT pg_temp.as_user(:s1, $$SELECT depots.upsert_savings_plan(991001, 1, 200, 'monthly')$$),
  'replacing a plan only counts it once');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.upsert_savings_plan(991001, 2, 1, 'monthly')$$),
  'second plan beyond the budget rejected');
SELECT pg_temp.check(pg_temp.as_user(:s2,
  format('SELECT depots.update_savings_plan(%s, 1, 1, %L)', (SELECT id FROM depots.savings_plans WHERE depot_id = 991001), 'monthly')),
  'student cannot update another depot''s plan');
SELECT pg_temp.check(NOT pg_temp.as_user(:s2,
  format('SELECT depots.delete_savings_plan(ARRAY[%s]::bigint[])', (SELECT id FROM depots.savings_plans WHERE depot_id = 991001)))
  AND EXISTS (SELECT 1 FROM depots.savings_plans WHERE depot_id = 991001),
  'student cannot delete another depot''s plan (silently ignored)');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM depots.savings_plans_with_asset WHERE depot_id = 991001)
                 AND NOT EXISTS (SELECT 1 FROM depots.savings_plans WHERE depot_id = 991001),
  'savings plans are private to the depot');
RESET ROLE;

-- the gate setup above must not leak into the class overview below
DELETE FROM users.lesson_progress
WHERE user_id IN ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002')
  AND lesson_id IN (SELECT id FROM users.tutorial_lessons WHERE path_id IN ('grundlagen', 'aktien', 'krypto', 'rohstoffe'));

-- Execution: due plans run once at the latest price, funded by the budget.
SELECT pg_temp.check(depots.execute_savings_plans() >= 1, 'execute_savings_plans runs the new plan');
SELECT pg_temp.check(
  (SELECT amount = 200 / 80.0 AND type = 'savings_plan' FROM depots.transactions
   WHERE depot_id = 991001 AND type = 'savings_plan'),
  'plan execution logs worth / latest price');
SELECT pg_temp.check((SELECT cash FROM depots.depots WHERE id = 991001) = 10000 - 2 * current_setting('config.commission')::numeric,
  'plan execution does not touch cash');
SELECT pg_temp.check(depots.execute_savings_plans() = 0 OR NOT EXISTS (
    SELECT 1 FROM depots.transactions WHERE depot_id = 991001 AND type = 'savings_plan' GROUP BY depot_id HAVING COUNT(*) > 1),
  'a plan is not executed twice in one period');

-- ---------------------------------------------------------------------------
-- Tutorial progress: no direct writes, private to the learner + teachers,
-- teacher RPCs gated.
-- ---------------------------------------------------------------------------
CREATE FUNCTION pg_temp.err_as(p_uid uuid, p_sql text) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE v text;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN EXECUTE p_sql; EXCEPTION WHEN OTHERS THEN v := SQLSTATE; END;
  EXECUTE 'RESET ROLE';
  RETURN v;
END $$;

SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$INSERT INTO users.lesson_progress (user_id, lesson_id, first_completed_at, last_completed_at, best_score, mastery)
    VALUES ('bbbbbbbb-0000-0000-0000-000000000001', 'portfolio.checkpoint', now(), now(), 1, 3)$$),
  'student cannot insert lesson progress (skip locks)');
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$INSERT INTO users.learner_stats (user_id, xp_total) VALUES ('bbbbbbbb-0000-0000-0000-000000000001', 1000000)$$),
  'student cannot insert learner stats');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$UPDATE users.tutorial_lessons SET virtual_cash_reward = 1e9$$),
  'student cannot change the catalog rewards');
SELECT pg_temp.check(pg_temp.as_user(:s1,
  $$SELECT users.record_lesson_completion('bbbbbbbb-0000-0000-0000-000000000002', 'grundlagen.warum-vorsorgen', 1, 1, NULL, now())$$)
  AND pg_temp.as_user(:s1, $$SELECT users.record_lesson_start('bbbbbbbb-0000-0000-0000-000000000002', 'portfolio.capm', now())$$),
  'student cannot call the internal record_lesson_start / record_lesson_completion');
SELECT pg_temp.check(NOT has_function_privilege('authenticated', 'users.is_lesson_unlocked(uuid, text)', 'EXECUTE')
                 AND NOT has_function_privilege('anon', 'users.complete_lesson(text, bigint, numeric, bigint)', 'EXECUTE'),
  'internal helpers and anon have no tutorial EXECUTE');

-- start_lesson as the user, then pretend 10 minutes passed (min_seconds)
CREATE FUNCTION pg_temp.attempt(p_uid uuid, p_lesson text) RETURNS bigint
LANGUAGE plpgsql AS $$
DECLARE v bigint;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  v := users.start_lesson(p_lesson);
  EXECUTE 'RESET ROLE';
  UPDATE users.lesson_attempts SET started_at = started_at - interval '10 minutes' WHERE id = v;
  RETURN v;
END $$;

SELECT pg_temp.check(pg_temp.err_as(:s1, format('SELECT users.complete_lesson(%L, %s, 1, 991001)',
         'grundlagen.warum-vorsorgen', pg_temp.attempt(:s1, 'grundlagen.warum-vorsorgen'))) IS NULL,
  'student completes a lesson into their own depot');
SELECT pg_temp.check(pg_temp.err_as(:s2, format('SELECT users.complete_lesson(%L, %s, 1, 991001)',
         'grundlagen.warum-vorsorgen', pg_temp.attempt(:s2, 'grundlagen.warum-vorsorgen'))) = '42501',
  'student cannot direct a reward into another depot');
SELECT pg_temp.check(pg_temp.err_as(:s1, format('SELECT users.complete_lesson(%L, %s, 1)',
         'grundlagen.rendite-zinseszins', (SELECT max(id) FROM users.lesson_attempts WHERE user_id = 'bbbbbbbb-0000-0000-0000-000000000002'))) = '42501',
  'student cannot complete another student''s attempt');
SELECT pg_temp.check(pg_temp.err_as(:s1, $$SELECT users.start_lesson('portfolio.capm')$$) = '42501',
  'student cannot start a locked lesson');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM users.lesson_progress WHERE user_id = 'bbbbbbbb-0000-0000-0000-000000000001')
                 AND NOT EXISTS (SELECT 1 FROM users.lesson_attempts WHERE user_id = 'bbbbbbbb-0000-0000-0000-000000000001')
                 AND NOT EXISTS (SELECT 1 FROM users.learner_overview WHERE user_id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  'tutorial progress is private to the learner');
SELECT pg_temp.check(EXISTS (SELECT 1 FROM users.tutorial_lessons), 'catalog is readable');
SELECT set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-00000000000f","role":"authenticated"}', true);
SELECT pg_temp.check(EXISTS (SELECT 1 FROM users.learner_overview WHERE user_id = 'bbbbbbbb-0000-0000-0000-000000000001' AND xp_total = 20),
  'space admin can read their members'' learner progress');
RESET ROLE;

SELECT pg_temp.check(pg_temp.err_as(:s1, $$SELECT * FROM users.tutorial_class_overview(992001)$$) = '42501',
  'student gets 42501 from tutorial_class_overview');
SELECT pg_temp.check(pg_temp.err_as(:s1, $$SELECT * FROM users.tutorial_class_lessons(992001)$$) = '42501',
  'student gets 42501 from tutorial_class_lessons');
SELECT pg_temp.check(pg_temp.err_as(:t, $$SELECT * FROM users.tutorial_class_overview(992001)$$) IS NULL
                 AND pg_temp.err_as(:t, $$SELECT * FROM users.tutorial_class_lessons(992001, 'bbbbbbbb-0000-0000-0000-000000000001')$$) IS NULL,
  'space admin can call the class RPCs for their space');
SELECT pg_temp.check(pg_temp.err_as(:t, $$SELECT * FROM users.tutorial_class_overview(users.public_space_id())$$) = '42501',
  'space admin cannot call the class RPCs for the public space');
SELECT pg_temp.check(
  (SELECT xp_total = 20 AND lessons_completed = 1 AND current_lesson_id = 'grundlagen.rendite-zinseszins'
   FROM users.tutorial_class_overview(992001) WHERE user_id = 'bbbbbbbb-0000-0000-0000-000000000001')
  AND NOT EXISTS (SELECT 1 FROM users.tutorial_class_overview(992001) WHERE user_id = 'bbbbbbbb-0000-0000-0000-00000000000f'),
  'class overview: per-student progress and next lesson, staff excluded');
SELECT pg_temp.check(
  (SELECT count(*) = 1 FROM users.tutorial_class_lessons(992001, 'bbbbbbbb-0000-0000-0000-000000000001')),
  'class lessons: one row per passed lesson');

-- ---------------------------------------------------------------------------
-- Guest mode: one depot, off the leaderboard, cleanup of stale guests.
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (id, is_anonymous, created_at, last_sign_in_at) VALUES
  ('cccccccc-0000-0000-0000-000000000001', true, now() - interval '60 days', now() - interval '60 days'),
  ('cccccccc-0000-0000-0000-000000000002', true, now(), now());
\set g_old '''cccccccc-0000-0000-0000-000000000001'''
\set g_new '''cccccccc-0000-0000-0000-000000000002'''

SELECT depots.new_depot_for_user(:g_new) AS g_new_depot \gset
SELECT pg_temp.check(pg_temp.err_as(:g_new, format('SELECT depots.new_depot_for_user(%L)', 'cccccccc-0000-0000-0000-000000000002')) = '42501',
  'guest cannot create a second depot');
SELECT pg_temp.check(pg_temp.err_as(:s1, format('SELECT depots.new_depot_for_user(%L)', 'bbbbbbbb-0000-0000-0000-000000000001')) IS NULL,
  'normal user can still create more depots');
SELECT pg_temp.check(NOT users.is_guest('bbbbbbbb-0000-0000-0000-000000000001')
                 AND users.is_guest('cccccccc-0000-0000-0000-000000000002')
                 AND NOT users.is_guest(gen_random_uuid()),
  'is_guest: anonymous only');

INSERT INTO depots.depots (id, created, cash, cash_start, users) OVERRIDING SYSTEM VALUE VALUES
  (991901, now(), 50000, 50000, '{cccccccc-0000-0000-0000-000000000001}');

SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT users.is_guest('cccccccc-0000-0000-0000-000000000002')$$),
  'client cannot call users.is_guest');
-- read as anon (public space, where the guest depots live)
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM depots.leaderboard WHERE id IN (991901, :g_new_depot)),
  'guest depots are not on the leaderboard');
SELECT set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000001","role":"authenticated"}', true);
SELECT pg_temp.check(EXISTS (SELECT 1 FROM depots.leaderboard WHERE id = 991001),
  '... while member depots are (read from the member''s space)');

-- shared depot: stale guest + normal user
INSERT INTO depots.depots (id, created, cash, cash_start, users) OVERRIDING SYSTEM VALUE VALUES
  (991902, now(), 50000, 50000, '{cccccccc-0000-0000-0000-000000000001,bbbbbbbb-0000-0000-0000-000000000002}');

INSERT INTO auth.users (id, is_anonymous, created_at, last_sign_in_at, email_change, email_change_sent_at) VALUES
  ('cccccccc-0000-0000-0000-000000000003', true, now() - interval '60 days', now() - interval '60 days', 'neu@example.org', now() - interval '1 day');

CALL users.cleanup_guests(0, '{"days":30}');
SELECT pg_temp.check(EXISTS (SELECT 1 FROM auth.users WHERE id = 'cccccccc-0000-0000-0000-000000000003'),
  'cleanup keeps a stale guest with a pending email change');
SELECT pg_temp.check((SELECT users = '{bbbbbbbb-0000-0000-0000-000000000002}'::uuid[] FROM depots.depots WHERE id = 991902),
  'cleanup removes the stale guest id from shared depots');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM auth.users WHERE id = 'cccccccc-0000-0000-0000-000000000001')
                 AND NOT EXISTS (SELECT 1 FROM depots.depots WHERE id = 991901),
  'cleanup removes the stale guest and its depot');
SELECT pg_temp.check(EXISTS (SELECT 1 FROM auth.users WHERE id = 'cccccccc-0000-0000-0000-000000000002')
                 AND EXISTS (SELECT 1 FROM depots.depots WHERE id = :g_new_depot)
                 AND EXISTS (SELECT 1 FROM auth.users WHERE id = 'bbbbbbbb-0000-0000-0000-000000000001')
                 AND EXISTS (SELECT 1 FROM depots.depots WHERE id IN (991001, 991002)),
  'cleanup keeps fresh guests and normal users');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$CALL users.cleanup_guests(0, '{}')$$), 'client cannot call cleanup_guests');
-- ---------------------------------------------------------------------------
-- Account deletion cleanup + depot settings (delete_own_depot, rename_depot)
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (id) VALUES
  ('dddddddd-0000-0000-0000-000000000001'),
  ('dddddddd-0000-0000-0000-000000000002'),
  ('dddddddd-0000-0000-0000-000000000003');
INSERT INTO depots.depots (id, created, cash, cash_start, users) OVERRIDING SYSTEM VALUE VALUES
  (992001, now(), 50000, 50000, '{dddddddd-0000-0000-0000-000000000001}'),
  (992002, now(), 50000, 50000, '{dddddddd-0000-0000-0000-000000000001,dddddddd-0000-0000-0000-000000000002}'),
  (992003, now(), 50000, 50000, '{dddddddd-0000-0000-0000-000000000003}');
INSERT INTO depots.transactions (depot_id, user_id, asset_id, amount, price, commission, type) VALUES
  (992001, 'dddddddd-0000-0000-0000-000000000001', 1, 1, 10, 0, 'user'),
  (992002, 'dddddddd-0000-0000-0000-000000000001', 1, 1, 10, 0, 'user');
\set d1 '''dddddddd-0000-0000-0000-000000000001'''
\set d2 '''dddddddd-0000-0000-0000-000000000002'''
\set d3 '''dddddddd-0000-0000-0000-000000000003'''

SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.delete_own_depot(992002)$$),
  'delete_own_depot rejects a non-member');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT depots.rename_depot(992002, 'Hack')$$),
  'rename_depot rejects a non-member');
SELECT pg_temp.check(pg_temp.as_user(:d2, $$SELECT depots.rename_depot(992002, '   ')$$),
  'rename_depot rejects an empty name');
SELECT pg_temp.check(pg_temp.as_user(:d2, $$SELECT depots.rename_depot(992002, repeat('x', 41))$$),
  'rename_depot rejects a name over 40 characters');
-- the call and its effect are checked in separate statements: a subquery in
-- the same statement reads the snapshot taken before the call
SELECT pg_temp.check(NOT pg_temp.as_user(:d2, $$SELECT depots.rename_depot(992002, '  Neuer Name ')$$),
  'member can rename a depot');
SELECT pg_temp.check((SELECT name FROM depots.depots WHERE id = 992002) = 'Neuer Name',
  '... and the name is trimmed');
SELECT pg_temp.check(NOT pg_temp.as_user(:d3, $$SELECT depots.delete_own_depot(992003)$$),
  'member can delete a solo depot');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM depots.depots WHERE id = 992003),
  '... and the solo depot is gone');
SELECT set_config('request.jwt.claims', json_build_object('sub', :d2::uuid, 'role', 'authenticated')::text, true);
SELECT pg_temp.check(depots.delete_own_depot(992002) = 'left',
  'delete_own_depot on a shared depot returns left');
SELECT set_config('request.jwt.claims', NULL, true);
SELECT pg_temp.check((SELECT users FROM depots.depots WHERE id = 992002) = '{dddddddd-0000-0000-0000-000000000001}'::uuid[],
  '... and only removes the caller');
SELECT pg_temp.check(pg_temp.as_user(:d3, $$SELECT depots.delete_own_depot(992001)$$),
  'delete_own_depot rejects a former member');

-- put user 2 back so the shared depot is really shared
UPDATE depots.depots SET users = '{dddddddd-0000-0000-0000-000000000001,dddddddd-0000-0000-0000-000000000002}' WHERE id = 992002;
INSERT INTO depots.transactions (depot_id, user_id, asset_id, amount, price, commission, type)
VALUES (992002, 'dddddddd-0000-0000-0000-000000000002', 1, 1, 10, 0, 'user');
DELETE FROM auth.users WHERE id = 'dddddddd-0000-0000-0000-000000000001';
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM depots.depots WHERE id = 992001),
  'deleting a user removes depots only they were in');
SELECT pg_temp.check((SELECT users FROM depots.depots WHERE id = 992002) = '{dddddddd-0000-0000-0000-000000000002}'::uuid[],
  'deleting a user keeps shared depots without the id');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM depots.transactions WHERE user_id = 'dddddddd-0000-0000-0000-000000000001')
                 AND (SELECT count(*) FROM depots.transactions WHERE depot_id = 992002 AND user_id IS NULL) = 1
                 AND (SELECT count(*) FROM depots.transactions WHERE depot_id = 992002) = 2,
  'deleting a user nulls transactions.user_id in shared depots');

-- ---------------------------------------------------------------------------
-- Inactive account cleanup (warning list, mark, cleanup_inactive)
-- ---------------------------------------------------------------------------
CREATE FUNCTION pg_temp.as_role(p_role text, p_sql text) RETURNS boolean
LANGUAGE plpgsql AS $$
DECLARE v boolean;
BEGIN
  EXECUTE format('SET LOCAL ROLE %I', p_role);
  v := pg_temp.raises(p_sql);
  EXECUTE 'RESET ROLE';
  RETURN v;
END $$;

-- e1 old, never warned | e2 fresh | e3 old guest | e4 old admin | e5 old, unconfirmed
-- e6 warned 10 days ago | e7 warned 40 days ago | e8 warned, then logged in again (activity newer than warning)
INSERT INTO auth.users (id, email, is_anonymous, email_confirmed_at, created_at, last_sign_in_at, raw_user_meta_data) VALUES
  ('eeeeeeee-0000-0000-0000-000000000001', 'e1@example.org', false, now() - interval '900 days', now() - interval '900 days', now() - interval '800 days', '{"name":"Erika"}'),
  ('eeeeeeee-0000-0000-0000-000000000002', 'e2@example.org', false, now() - interval '900 days', now() - interval '900 days', now() - interval '5 days', NULL),
  ('eeeeeeee-0000-0000-0000-000000000003', NULL,             true,  NULL,                       now() - interval '900 days', now() - interval '800 days', NULL),
  ('eeeeeeee-0000-0000-0000-000000000004', 'e4@example.org', false, now() - interval '900 days', now() - interval '900 days', now() - interval '800 days', NULL),
  ('eeeeeeee-0000-0000-0000-000000000005', 'e5@example.org', false, NULL,                       now() - interval '900 days', now() - interval '800 days', NULL),
  ('eeeeeeee-0000-0000-0000-000000000006', 'e6@example.org', false, now() - interval '900 days', now() - interval '900 days', now() - interval '800 days', NULL),
  ('eeeeeeee-0000-0000-0000-000000000007', 'e7@example.org', false, now() - interval '900 days', now() - interval '900 days', now() - interval '800 days', NULL),
  ('eeeeeeee-0000-0000-0000-000000000008', 'e8@example.org', false, now() - interval '900 days', now() - interval '900 days', now() - interval '760 days', NULL);
INSERT INTO users.special_roles (user_id, user_role) VALUES ('eeeeeeee-0000-0000-0000-000000000004', 'admin');
INSERT INTO users.inactivity_warnings (user_id, warned_at) VALUES
  ('eeeeeeee-0000-0000-0000-000000000006', now() - interval '10 days'),
  ('eeeeeeee-0000-0000-0000-000000000007', now() - interval '40 days'),
  ('eeeeeeee-0000-0000-0000-000000000008', now() - interval '780 days');

SELECT pg_temp.check((SELECT array_agg(user_id ORDER BY user_id)
                      FROM users.pending_inactivity_warnings()
                      WHERE user_id::text LIKE 'eeeeeeee-%')
                     = ARRAY['eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000008']::uuid[],
  'pending warnings: old users, incl. one who logged in after the last warning; not fresh, guest, admin, unconfirmed or already warned');
SELECT pg_temp.check((SELECT name = 'Erika' AND email = 'e1@example.org'
                             AND delete_after > now() + interval '29 days' AND delete_after < now() + interval '31 days'
                      FROM users.pending_inactivity_warnings()
                      WHERE user_id = 'eeeeeeee-0000-0000-0000-000000000001'),
  'pending warnings: name, email, delete_after (at least 30 days ahead)');

SELECT pg_temp.check(NOT pg_temp.as_role('service_worker', $$SELECT * FROM users.pending_inactivity_warnings()$$),
  'service_worker can call pending_inactivity_warnings');
SELECT pg_temp.check(NOT pg_temp.as_role('service_worker', $$SELECT users.mark_inactivity_warned('eeeeeeee-0000-0000-0000-000000000001')$$),
  'service_worker can call mark_inactivity_warned');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM users.pending_inactivity_warnings() WHERE user_id = 'eeeeeeee-0000-0000-0000-000000000001'),
  '... and a warned user is no longer pending');
SELECT pg_temp.check((SELECT warned_at > now() - interval '1 minute' FROM users.inactivity_warnings
                      WHERE user_id = 'eeeeeeee-0000-0000-0000-000000000001'),
  '... with warned_at = now()');
SELECT pg_temp.check(pg_temp.as_user(:s1, $$SELECT * FROM users.pending_inactivity_warnings()$$)
                 AND pg_temp.as_user(:s1, $$SELECT users.mark_inactivity_warned('eeeeeeee-0000-0000-0000-000000000001')$$)
                 AND pg_temp.as_user(:s1, $$SELECT users.last_activity('eeeeeeee-0000-0000-0000-000000000001')$$)
                 AND pg_temp.as_user(:s1, $$CALL users.cleanup_inactive(0, '{}')$$)
                 AND pg_temp.as_user(:s1, $$SELECT * FROM users.inactivity_warnings$$),
  'authenticated cannot call the inactivity functions or read inactivity_warnings');
SELECT pg_temp.check(pg_temp.as_role('anon', $$SELECT * FROM users.pending_inactivity_warnings()$$)
                 AND pg_temp.as_role('anon', $$SELECT users.mark_inactivity_warned('eeeeeeee-0000-0000-0000-000000000001')$$),
  'anon cannot call pending_inactivity_warnings or mark_inactivity_warned');
SELECT pg_temp.check(pg_temp.as_role('service_worker', $$CALL users.cleanup_inactive(0, '{}')$$)
                 AND pg_temp.as_role('service_worker', $$SELECT * FROM users.inactivity_warnings$$),
  'service_worker cannot call cleanup_inactive or read inactivity_warnings directly');

CALL users.cleanup_inactive(0, '{"years": 2, "notice_days": 30}');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM auth.users WHERE id IN
                       ('eeeeeeee-0000-0000-0000-000000000005', 'eeeeeeee-0000-0000-0000-000000000007')),
  'cleanup_inactive deletes old unconfirmed users and users warned more than 30 days ago');
SELECT pg_temp.check((SELECT count(*) FROM auth.users WHERE id::text LIKE 'eeeeeeee-%') = 6
                 AND NOT EXISTS (SELECT 1 FROM users.inactivity_warnings WHERE user_id = 'eeeeeeee-0000-0000-0000-000000000007'),
  'cleanup_inactive keeps unwarned, freshly warned, stale-warned, fresh, guest and admin users');

-- ---------------------------------------------------------------------------
-- Admin role guard (2026-12-21): no self-revoke, never the last admin
-- ---------------------------------------------------------------------------
-- SQLSTATE of p_sql run as the superuser with the given JWT sub (RLS
-- bypassed: reaches the trigger even for callers RLS would stop)
CREATE FUNCTION pg_temp.err_claims(p_uid uuid, p_sql text) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE v text;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  BEGIN EXECUTE p_sql; EXCEPTION WHEN OTHERS THEN v := SQLSTATE; END;
  PERFORM set_config('request.jwt.claims', '', true);
  RETURN v;
END $$;

INSERT INTO auth.users (id) VALUES
  ('ffffffff-0000-0000-0000-000000000001'),
  ('ffffffff-0000-0000-0000-000000000002'),
  ('ffffffff-0000-0000-0000-000000000003');
INSERT INTO users.special_roles (user_id, user_role) VALUES
  ('ffffffff-0000-0000-0000-000000000001', 'admin'),
  ('ffffffff-0000-0000-0000-000000000002', 'admin');
\set f1 '''ffffffff-0000-0000-0000-000000000001'''
\set f2 '''ffffffff-0000-0000-0000-000000000002'''
\set f3 '''ffffffff-0000-0000-0000-000000000003'''

SELECT pg_temp.check(pg_temp.err_as(:f1, $$SELECT users.revoke_role('ffffffff-0000-0000-0000-000000000001', 'admin')$$) = '42501'
                 AND pg_temp.err_as(:f1, $$DELETE FROM users.special_roles WHERE user_id = 'ffffffff-0000-0000-0000-000000000001'$$) = '42501'
                 AND pg_temp.err_as(:f1, $$UPDATE users.special_roles SET user_role = 'teacher' WHERE user_id = 'ffffffff-0000-0000-0000-000000000001'$$) = '42501'
                 AND EXISTS (SELECT 1 FROM users.special_roles WHERE user_id = :f1 AND user_role = 'admin'),
  'admin guard: an admin cannot revoke their own admin role (RPC, DELETE, UPDATE)');
SELECT pg_temp.check(pg_temp.err_as(:f3, $$SELECT users.revoke_role('ffffffff-0000-0000-0000-000000000002', 'admin')$$) IS NULL
                 AND EXISTS (SELECT 1 FROM users.special_roles WHERE user_id = :f2 AND user_role = 'admin'),
  'admin guard: a non-admin revoke matches no row (RLS)');
SELECT (pg_temp.err_as(:f1, $$SELECT users.revoke_role('ffffffff-0000-0000-0000-000000000002', 'admin')$$) IS NULL) AS ok \gset
SELECT pg_temp.check(:'ok'::boolean
                 AND NOT EXISTS (SELECT 1 FROM users.special_roles WHERE user_id = :f2),
  'admin guard: an admin can revoke another admin while others remain');
-- leave F1 as the only admin (no claims: unchecked, as GoTrue / jobs run)
SELECT set_config('request.jwt.claims', '', true);
DELETE FROM users.special_roles WHERE user_role = 'admin' AND user_id <> 'ffffffff-0000-0000-0000-000000000001';
SELECT pg_temp.check(pg_temp.err_claims(:f2, $$DELETE FROM users.special_roles WHERE user_id = 'ffffffff-0000-0000-0000-000000000001'$$) = '55000'
                 AND pg_temp.err_claims(:f2, $$UPDATE users.special_roles SET user_role = 'teacher' WHERE user_id = 'ffffffff-0000-0000-0000-000000000001'$$) = '55000'
                 AND (SELECT count(*) FROM users.special_roles WHERE user_role = 'admin') = 1,
  'admin guard: the last admin cannot be revoked');
SELECT (pg_temp.err_as(:f1, $$SELECT users.grant_role('ffffffff-0000-0000-0000-000000000003', 'teacher')$$) IS NULL) AS ok1 \gset
SELECT (pg_temp.err_as(:f1, $$SELECT users.revoke_role('ffffffff-0000-0000-0000-000000000003', 'teacher')$$) IS NULL) AS ok2 \gset
SELECT pg_temp.check(:'ok1'::boolean AND :'ok2'::boolean
                 AND NOT EXISTS (SELECT 1 FROM users.special_roles WHERE user_id = :f3),
  'admin guard: other roles are not affected');

\o
\echo 'security.sql: ALL PASS'
ROLLBACK;
