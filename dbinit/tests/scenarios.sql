-- =============================================================================
-- tests/scenarios.sql — scenario catalog (depots.scenarios & co.)
-- -----------------------------------------------------------------------------
-- publish_scenario (admin only, validates >= 20 price rows and rule ranges,
-- fills scenario_days), RLS (published readable by every logged-in user, drafts,
-- days, rules and events admin only, writes admin only) and the guard triggers
-- (mechanics frozen after publish, texts editable).
--
-- Uses a synthetic asset with synthetic prices. One transaction, ROLLs BACK.
--
--     psql -d postgres -f dbinit/tests/scenarios.sql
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

-- SQLSTATE the statement raises, NULL if it succeeds
CREATE FUNCTION pg_temp.sqlstate_of(p_sql text) RETURNS text
LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN SQLSTATE;
END $$;

-- run p_sql as the given user (authenticated role + JWT claims); returns the
-- SQLSTATE it raised, or NULL
CREATE FUNCTION pg_temp.as_user(p_uid uuid, p_sql text) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE v text;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  v := pg_temp.sqlstate_of(p_sql);
  EXECUTE 'RESET ROLE';
  RETURN v;
END $$;

-- count rows visible to the user
CREATE FUNCTION pg_temp.count_as(p_uid uuid, p_sql text) RETURNS bigint
LANGUAGE plpgsql AS $$
DECLARE v bigint;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  EXECUTE p_sql INTO v;
  EXECUTE 'RESET ROLE';
  RETURN v;
END $$;

-- ---------------------------------------------------------------------------
-- Fixture: an admin, a student, a synthetic asset with 30 daily prices
-- (2031-03-01 .. 2031-03-30) and one with only 10.
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (id) VALUES
  ('cccccccc-0000-0000-0000-000000000001'),
  ('cccccccc-0000-0000-0000-000000000002');
INSERT INTO users.special_roles (user_id, user_role) VALUES ('cccccccc-0000-0000-0000-000000000001', 'admin');

INSERT INTO api.assets (id, symbol, name, asset_type) VALUES
  (990001, 'SCEN_TEST_A', 'Scenario test asset', 'stock'),
  (990002, 'SCEN_TEST_B', 'Scenario test asset (short)', 'stock');
INSERT INTO api.asset_prices (asset_id, tstamp, open, close)
SELECT 990001, DATE '2031-03-01' + g, 100, 100 + g FROM generate_series(0, 29) g;
INSERT INTO api.asset_prices (asset_id, tstamp, open, close)
SELECT 990002, DATE '2031-03-01' + g, 50, 50 + g FROM generate_series(0, 9) g;

-- draft scenarios created as the admin (RLS insert policy)
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}', true);
INSERT INTO depots.scenarios (id, title, asset_id, start_date, end_date) OVERRIDING SYSTEM VALUE VALUES
  (9901, 'Draft A',      990001, '2031-03-01', '2031-03-30'),
  (9902, 'Short prices', 990002, '2031-03-01', '2031-03-10'),
  (9903, 'Bad rule',     990001, '2031-03-01', '2031-03-30'),
  (9904, 'Other draft',  990001, '2031-03-01', '2031-03-30');
INSERT INTO depots.scenario_rules (scenario_id, kind, from_date, to_date, min_value, max_value, feedback_ok) VALUES
  (9901, 'exposure_band', '2031-03-05', '2031-03-20', 0.5, 1, 'ok'),
  (9901, 'no_sell',       '2031-03-10', '2031-03-15', NULL, NULL, 'ok'),
  (9903, 'no_sell',       '2031-02-20', '2031-03-15', NULL, NULL, 'ok');
INSERT INTO depots.scenario_events (scenario_id, event_date, title) VALUES (9901, '2031-03-05', 'News');
RESET ROLE;

SELECT pg_temp.check((SELECT created_by FROM depots.scenarios WHERE id = 9901) = 'cccccccc-0000-0000-0000-000000000001',
  'created_by defaults to the admin');

-- ---------------------------------------------------------------------------
-- Non-admin: no writes, no publish, no draft access
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000002',
  $$INSERT INTO depots.scenarios (title, asset_id, start_date, end_date) VALUES ('x', 990001, '2031-03-01', '2031-03-30')$$) = '42501',
  'non-admin cannot insert a scenario (RLS)');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000002',
  $$INSERT INTO depots.scenario_rules (scenario_id, kind, from_date, to_date) VALUES (9901, 'no_sell', '2031-03-05', '2031-03-06')$$) = '42501',
  'non-admin cannot insert a rule (RLS)');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000002',
  $$INSERT INTO depots.scenario_events (scenario_id, event_date, title) VALUES (9901, '2031-03-05', 'x')$$) = '42501',
  'non-admin cannot insert an event (RLS)');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000002',
  $$SELECT depots.publish_scenario(9901)$$) = '42501',
  'non-admin cannot publish');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000002',
  $$UPDATE depots.scenarios SET title = 'hacked' WHERE id = 9901$$) IS NULL
  AND (SELECT title FROM depots.scenarios WHERE id = 9901) = 'Draft A',
  'non-admin update of a draft matches no row (RLS hides it)');
SELECT pg_temp.check(pg_temp.count_as('cccccccc-0000-0000-0000-000000000002', 'SELECT count(*) FROM depots.scenarios') = 0,
  'student sees no draft scenarios');
SELECT pg_temp.check(pg_temp.count_as('cccccccc-0000-0000-0000-000000000001', 'SELECT count(*) FROM depots.scenarios WHERE id BETWEEN 9901 AND 9904') = 4,
  'admin sees drafts');
SELECT pg_temp.check(pg_temp.count_as('cccccccc-0000-0000-0000-000000000002',
  'SELECT (SELECT count(*) FROM depots.scenario_rules) + (SELECT count(*) FROM depots.scenario_events) + (SELECT count(*) FROM depots.scenario_days)') = 0,
  'student reads no rules, events or days');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000002',
  $$INSERT INTO depots.scenario_days (scenario_id, day_index, tstamp, close) VALUES (9901, 0, '2031-03-01', 1)$$) = '42501',
  'non-admin cannot write scenario_days');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$INSERT INTO depots.scenario_days (scenario_id, day_index, tstamp, close) VALUES (9901, 0, '2031-03-01', 1)$$) = '42501',
  'even an admin cannot write scenario_days directly');

-- ---------------------------------------------------------------------------
-- publish_scenario validation
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$SELECT depots.publish_scenario(9902)$$) = '22023',
  'publish rejects fewer than 20 price rows');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$SELECT depots.publish_scenario(9903)$$) = '22023',
  'publish rejects rules outside the date range');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$SELECT depots.publish_scenario(-1)$$) = '22023',
  'publish rejects an unknown scenario');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM depots.scenario_days WHERE scenario_id IN (9902, 9903))
                 AND (SELECT count(*) FROM depots.scenarios WHERE status = 'draft' AND id IN (9902, 9903)) = 2,
  'failed publishes leave no days and keep the draft');

-- ---------------------------------------------------------------------------
-- publish success
-- ---------------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT depots.publish_scenario(9901) AS n \gset
RESET ROLE;
SELECT pg_temp.check(:n = 30, 'publish returns the number of days');
SELECT pg_temp.check((SELECT count(*) FROM depots.scenario_days WHERE scenario_id = 9901) = 30
                 AND (SELECT min(day_index) FROM depots.scenario_days WHERE scenario_id = 9901) = 0
                 AND (SELECT max(day_index) FROM depots.scenario_days WHERE scenario_id = 9901) = 29,
  'publish fills scenario_days with day_index 0..29');
SELECT pg_temp.check((SELECT tstamp FROM depots.scenario_days WHERE scenario_id = 9901 AND day_index = 0) = '2031-03-01'
                 AND (SELECT close FROM depots.scenario_days WHERE scenario_id = 9901 AND day_index = 29) = 129,
  'scenario_days carry the dates and closes in order');
SELECT pg_temp.check((SELECT status FROM depots.scenarios WHERE id = 9901) = 'published'
                 AND (SELECT published_at FROM depots.scenarios WHERE id = 9901) IS NOT NULL,
  'scenario is published with published_at');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$SELECT depots.publish_scenario(9901)$$) = '22023',
  'publishing twice is rejected');

-- ---------------------------------------------------------------------------
-- Visibility after publish
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.count_as('cccccccc-0000-0000-0000-000000000002', 'SELECT count(*) FROM depots.scenarios') = 1
                 AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000002', 'SELECT count(*) FROM depots.scenarios WHERE id = 9901') = 1,
  'student reads the published scenario but not the drafts');
SELECT pg_temp.check(pg_temp.count_as('cccccccc-0000-0000-0000-000000000002', 'SELECT count(*) FROM depots.scenario_days') = 0
                 AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000001', 'SELECT count(*) FROM depots.scenario_days') = 30,
  'scenario_days stay admin only after publish');

-- ---------------------------------------------------------------------------
-- Guard: mechanics frozen, texts editable
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET end_date = '2031-03-29' WHERE id = 9901$$) = '55000',
  'guard blocks changing dates after publish');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET seconds_per_day = 2 WHERE id = 9901$$) = '55000',
  'guard blocks changing the speed after publish');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET asset_id = 1 WHERE id = 9901$$) = '55000',
  'guard blocks changing the asset after publish');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET virtual_start_cash = 1 WHERE id = 9901$$) = '55000',
  'guard blocks changing the start cash after publish');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET status = 'draft' WHERE id = 9901$$) = '55000',
  'guard blocks going back to draft');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$DELETE FROM depots.scenarios WHERE id = 9901$$) = '55000',
  'guard blocks deleting a published scenario');
-- (the effect is checked in a second statement: a statement does not see
-- changes made by a function it calls)
SELECT coalesce(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$UPDATE depots.scenarios SET title = 'Renamed', summary = 'new', description_md = '# md', reward_virtual_cash = 50 WHERE id = 9901$$), 'ok') AS st \gset
SELECT pg_temp.check(:'st' = 'ok' AND (SELECT title FROM depots.scenarios WHERE id = 9901) = 'Renamed'
                 AND (SELECT reward_virtual_cash FROM depots.scenarios WHERE id = 9901) = 50,
  'texts and reward amounts stay editable after publish');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$INSERT INTO depots.scenario_rules (scenario_id, kind, from_date, to_date) VALUES (9901, 'no_sell', '2031-03-05', '2031-03-06')$$) = '55000',
  'guard blocks adding a rule after publish');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$UPDATE depots.scenario_rules SET weight = 5 WHERE scenario_id = 9901$$) = '55000',
  'guard blocks changing rule mechanics after publish');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$DELETE FROM depots.scenario_rules WHERE scenario_id = 9901$$) = '55000',
  'guard blocks deleting rules after publish');
SELECT coalesce(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$UPDATE depots.scenario_rules SET feedback_ok = 'edited', feedback_fail = 'edited' WHERE scenario_id = 9901$$), 'ok') AS st \gset
SELECT pg_temp.check(:'st' = 'ok' AND (SELECT count(*) FROM depots.scenario_rules WHERE scenario_id = 9901 AND feedback_ok = 'edited') = 2,
  'rule feedback texts stay editable after publish');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$UPDATE depots.scenario_events SET title = 'edited' WHERE scenario_id = 9901$$) IS NULL,
  'events stay editable after publish (no error)');

-- drafts stay fully editable and deletable (incl. rules)
SELECT coalesce(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$UPDATE depots.scenarios SET end_date = '2031-03-29', seconds_per_day = 2 WHERE id = 9904$$), 'ok') AS st1 \gset
SELECT coalesce(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$DELETE FROM depots.scenarios WHERE id = 9903$$), 'ok') AS st2 \gset
SELECT pg_temp.check(:'st1' = 'ok' AND :'st2' = 'ok'
                 AND (SELECT seconds_per_day FROM depots.scenarios WHERE id = 9904) = 2
                 AND NOT EXISTS (SELECT 1 FROM depots.scenarios WHERE id = 9903)
                 AND NOT EXISTS (SELECT 1 FROM depots.scenario_rules WHERE scenario_id = 9903),
  'drafts can change mechanics and be deleted (rules cascade)');

-- archive
SELECT coalesce(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET status = 'archived' WHERE id = 9901$$), 'ok') AS st \gset
SELECT pg_temp.check(:'st' = 'ok' AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000002', 'SELECT count(*) FROM depots.scenarios') = 0,
  'admin can archive; archived scenarios disappear for students');

-- table constraints
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$INSERT INTO depots.scenarios (title, asset_id, start_date, end_date, seconds_per_day) VALUES ('x', 990001, '2031-03-01', '2031-03-30', 0.1)$$) = '23514',
  'seconds_per_day below 0.25 is rejected');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  $$INSERT INTO depots.scenario_rules (scenario_id, kind, from_date, to_date, min_value, max_value) VALUES (9904, 'exposure_band', '2031-03-05', '2031-03-06', 0.9, 0.2)$$) = '23514',
  'exposure_band needs min <= max');

\o
\echo 'scenarios.sql: ALL PASS'
ROLLBACK;
