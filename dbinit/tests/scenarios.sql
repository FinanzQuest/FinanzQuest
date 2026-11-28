-- =============================================================================
-- tests/scenarios.sql — scenario catalog (depots.scenarios & co.)
-- -----------------------------------------------------------------------------
-- publish_scenario (admin only, validates >= 20 price rows and rule ranges,
-- fills scenario_days), RLS (published readable by every logged-in user, drafts,
-- days, rules and events admin only, writes admin only) and the guard triggers
-- (mechanics frozen after publish, texts editable), then scenario runs
-- (clock, start, state, pause, trade, abandon, RLS) with explicit p_at.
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


-- ===========================================================================
-- Runs (step 2): server clock, start, state, pause, trade, abandon, RLS.
-- Workers are called with explicit p_at; wrappers only for permission checks.
-- Scenario 9905: asset 990001 (closes 100..129 = 100 + day_index), 10 s/day,
-- 10000 cash, start_exposure 0.5.
-- ===========================================================================
INSERT INTO auth.users (id) VALUES
  ('cccccccc-0000-0000-0000-000000000003'),
  ('cccccccc-0000-0000-0000-000000000004');
INSERT INTO depots.scenarios (id, title, asset_id, start_date, end_date, seconds_per_day, start_exposure)
OVERRIDING SYSTEM VALUE VALUES (9905, 'Run scenario', 990001, '2031-03-01', '2031-03-30', 10, 0.5);
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT depots.publish_scenario(9905);
RESET ROLE;

-- start: validation, start_exposure as day-0 trade
SELECT pg_temp.check(pg_temp.sqlstate_of($$SELECT depots.record_scenario_start(NULL, 9905, now())$$) = '42501',
  'start: not logged in -> 42501');
SELECT pg_temp.check(pg_temp.sqlstate_of($$SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000002', 9904, now())$$) = '22023',
  'start: unpublished scenario -> 22023');
SELECT pg_temp.check(pg_temp.sqlstate_of($$SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000002', 424242, now())$$) = '22023',
  'start: unknown scenario -> 22023');

SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000002', 9905, timestamptz '2031-06-01 12:00:00+00') AS run_a \gset
SELECT pg_temp.check((SELECT virtual_cash = 5000 AND units = 50 AND status = 'running' AND seconds_per_day = 10
                      FROM depots.scenario_runs WHERE id = :run_a)
  AND (SELECT count(*) = 1 AND bool_and(day_index = 0 AND side = 'buy' AND units = 50 AND price = 100)
       FROM depots.scenario_trades WHERE run_id = :run_a),
  'start: start_exposure bought at the day-0 close as a day-0 trade');
SELECT pg_temp.check(depots.record_scenario_start('cccccccc-0000-0000-0000-000000000002', 9905, timestamptz '2031-06-01 12:00:05+00') = :run_a
  AND (SELECT count(*) FROM depots.scenario_runs WHERE user_id = 'cccccccc-0000-0000-0000-000000000002') = 1,
  'start: an existing running run is returned');
SELECT pg_temp.check(pg_temp.sqlstate_of(
  $$INSERT INTO depots.scenario_runs (scenario_id, user_id, seconds_per_day, virtual_cash) VALUES (9905, 'cccccccc-0000-0000-0000-000000000002', 10, 1)$$) = '23505',
  'unique index: one running run per user and scenario');

-- clock: index advances with time, never beyond the current day
SELECT pg_temp.check(depots.scenario_run_day(:run_a, timestamptz '2031-06-01 12:00:05+00') = 0
  AND depots.scenario_run_day(:run_a, timestamptz '2031-06-01 12:00:25+00') = 2
  AND depots.scenario_run_day(:run_a, timestamptz '2031-05-01 00:00:00+00') = 0
  AND depots.scenario_run_day(:run_a, timestamptz '2040-01-01 00:00:00+00') = 29,
  'clock: day index advances with time, floor(), capped at the last day');
SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000002', :run_a, NULL, timestamptz '2031-06-01 12:00:25+00') AS st \gset
SELECT pg_temp.check((:'st'::jsonb #>> '{run,day_index}')::int = 2
  AND jsonb_array_length(:'st'::jsonb -> 'days') = 3
  AND (SELECT max((d ->> 'day_index')::int) FROM jsonb_array_elements(:'st'::jsonb -> 'days') d) = 2
  AND (:'st'::jsonb #>> '{run,close}')::numeric = 102
  AND (:'st'::jsonb #>> '{run,next_day_in}')::numeric = 5,
  'state: only days up to the current one, no future days leaked');
SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000002', :run_a, 1, timestamptz '2031-06-01 12:00:25+00') AS st \gset
SELECT pg_temp.check(jsonb_array_length(:'st'::jsonb -> 'days') = 1 AND (:'st'::jsonb #>> '{days,0,day_index}')::int = 2,
  'state: p_after_index returns only newer days');

-- pause freezes the clock, resume continues
SELECT depots.record_scenario_pause('cccccccc-0000-0000-0000-000000000002', :run_a, true, timestamptz '2031-06-01 12:00:25+00');
SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000002', :run_a, NULL, timestamptz '2031-06-01 12:16:40+00') AS st \gset
SELECT pg_temp.check((:'st'::jsonb #>> '{run,day_index}')::int = 2 AND (:'st'::jsonb #>> '{run,paused}')::boolean
  AND jsonb_array_length(:'st'::jsonb -> 'days') = 3 AND (:'st'::jsonb #> '{run,next_day_in}') = 'null'::jsonb,
  'pause: clock frozen while paused');
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', %s, 'buy', 1, NULL, timestamptz '2031-06-01 12:16:40+00')$$, :run_a)) = '22023',
  'trade while paused -> 22023');
SELECT depots.record_scenario_pause('cccccccc-0000-0000-0000-000000000002', :run_a, false, timestamptz '2031-06-01 12:16:40+00');
SELECT pg_temp.check(depots.scenario_run_day(:run_a, timestamptz '2031-06-01 12:16:45+00') = 3
  AND depots.scenario_run_day(:run_a, timestamptz '2031-06-01 12:16:55+00') = 4,
  'resume: clock continues from the frozen elapsed time');

-- trades fill at the current close (day 3 = 103), no commission
SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', :run_a, 'buy', 1030, NULL, timestamptz '2031-06-01 12:16:45+00') AS tr \gset
SELECT pg_temp.check((:'tr'::jsonb ->> 'price')::numeric = 103 AND (:'tr'::jsonb ->> 'day_index')::int = 3
  AND (:'tr'::jsonb ->> 'units')::numeric = 10 AND (:'tr'::jsonb ->> 'virtual_cash')::numeric = 3970
  AND (:'tr'::jsonb ->> 'units_held')::numeric = 60
  AND (SELECT price = 103 AND day_index = 3 FROM depots.scenario_trades WHERE id = (:'tr'::jsonb ->> 'trade_id')::bigint),
  'buy: filled at the current close, by EUR amount, no commission');
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', %s, 'buy', 3970.01, NULL, timestamptz '2031-06-01 12:16:45+00')$$, :run_a)) = '22023',
  'buy: more than the cash is rejected');
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', %s, 'sell', NULL, 60.0001, timestamptz '2031-06-01 12:16:45+00')$$, :run_a)) = '22023',
  'sell: more than the units held is rejected');
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', %s, 'buy', -5, NULL, timestamptz '2031-06-01 12:16:45+00')$$, :run_a)) = '22023'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', %s, 'hold', 5, NULL, timestamptz '2031-06-01 12:16:45+00')$$, :run_a)) = '22023',
  'trade: negative amount and unknown side are rejected');
SELECT pg_temp.check((SELECT virtual_cash = 3970 AND units = 60 FROM depots.scenario_runs WHERE id = :run_a)
  AND (SELECT count(*) FROM depots.scenario_trades WHERE run_id = :run_a) = 2,
  'rejected trades change nothing');
SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', :run_a, 'sell', NULL, NULL, timestamptz '2031-06-01 12:16:45+00') AS tr \gset
SELECT pg_temp.check((:'tr'::jsonb ->> 'virtual_cash')::numeric = 10150 AND (:'tr'::jsonb ->> 'units_held')::numeric = 0,
  'sell: NULL units sells everything at the current close');
SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', :run_a, 'buy', 2000, NULL, timestamptz '2031-06-01 12:16:47+00');
SELECT pg_temp.check((SELECT virtual_cash = 8150 FROM depots.scenario_runs WHERE id = :run_a),
  'buy: cash reduced by the amount');

-- foreign run
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000003', %s, NULL, now())$$, :run_a)) = '42501'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000003', %s, 'buy', 1, NULL, now())$$, :run_a)) = '42501'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_pause('cccccccc-0000-0000-0000-000000000003', %s, true, now())$$, :run_a)) = '42501'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_abandon('cccccccc-0000-0000-0000-000000000003', %s, now())$$, :run_a)) = '42501',
  'foreign run: state, trade, pause and abandon -> 42501');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000003', format('SELECT depots.get_scenario_state(%s)', :run_a)) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000003', format($f$SELECT depots.trade_scenario(%s, 'buy', 1)$f$, :run_a)) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000003', format('SELECT depots.set_scenario_paused(%s, true)', :run_a)) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000003', format('SELECT depots.abandon_scenario_run(%s)', :run_a)) = '42501',
  'foreign run through the client wrappers -> 42501');

-- RLS and grants: own rows readable, no client writes, no worker EXECUTE
SELECT pg_temp.check(pg_temp.count_as('cccccccc-0000-0000-0000-000000000002', 'SELECT count(*) FROM depots.scenario_runs') = 1
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000002', 'SELECT count(*) FROM depots.scenario_trades') = 4
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000003', 'SELECT count(*) FROM depots.scenario_runs') = 0
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000003', 'SELECT count(*) FROM depots.scenario_trades') = 0,
  'RLS: runs and trades readable by the owner only');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000002', $$UPDATE depots.scenario_runs SET virtual_cash = 1e9$$) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000002', $$INSERT INTO depots.scenario_trades (run_id, day_index, side, units, price) VALUES (1, 0, 'buy', 1, 1)$$) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000002', $$DELETE FROM depots.scenario_runs$$) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000002', $$INSERT INTO depots.scenario_rewards (user_id, scenario_id, kind, run_id, virtual_amount) VALUES ('cccccccc-0000-0000-0000-000000000002', 9905, 'base', 1, 1e6)$$) = '42501',
  'no client writes on runs, trades, rewards');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000002', 'SELECT depots.record_scenario_start(auth.uid(), 9905, now())') = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000002', format('SELECT depots.scenario_run_day(%s, now())', :run_a)) = '42501',
  'workers and the clock helper have no client EXECUTE');

-- lazy finish at the last day (no payout), then nothing can change
SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000002', :run_a, 25, timestamptz '2031-06-01 14:00:00+00') AS st \gset
SELECT pg_temp.check((:'st'::jsonb #>> '{run,status}') = 'finished' AND (:'st'::jsonb #>> '{run,day_index}')::int = 29
  AND jsonb_array_length(:'st'::jsonb -> 'days') = 4
  AND abs((:'st'::jsonb #>> '{run,final_value}')::numeric - (8150 + 2000 / 103.0 * 129)) < 0.000001
  AND (SELECT status = 'finished' AND finished_at IS NOT NULL AND resumed_at IS NULL FROM depots.scenario_runs WHERE id = :run_a)
  AND NOT EXISTS (SELECT 1 FROM depots.scenario_rewards),
  'state: reaching the last day finishes the run lazily (final_value set, no reward)');
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', %s, 'buy', 1, NULL, timestamptz '2031-06-01 14:00:01+00')$$, :run_a)) = '22023'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_pause('cccccccc-0000-0000-0000-000000000002', %s, true, timestamptz '2031-06-01 14:00:01+00')$$, :run_a)) = '22023'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_abandon('cccccccc-0000-0000-0000-000000000002', %s, timestamptz '2031-06-01 14:00:01+00')$$, :run_a)) = '22023',
  'finished run: trade, pause and abandon -> 22023');
SELECT pg_temp.check(depots.record_scenario_start('cccccccc-0000-0000-0000-000000000002', 9905, timestamptz '2031-06-01 14:01:00+00') <> :run_a,
  'a finished run does not block a new start');

-- abandon, then a fresh run
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000003', 9905, timestamptz '2031-06-01 12:00:00+00') AS run_b \gset
SELECT depots.record_scenario_abandon('cccccccc-0000-0000-0000-000000000003', :run_b, timestamptz '2031-06-01 12:00:30+00');
SELECT pg_temp.check((SELECT status = 'abandoned' AND finished_at IS NOT NULL FROM depots.scenario_runs WHERE id = :run_b)
  AND depots.record_scenario_start('cccccccc-0000-0000-0000-000000000003', 9905, timestamptz '2031-06-01 12:01:00+00') <> :run_b,
  'abandon ends the run; a new start creates a new run');

-- start rate limit: 20 starts per user and Berlin day
DO $$
BEGIN
  FOR i IN 1..20 LOOP
    PERFORM depots.record_scenario_abandon('cccccccc-0000-0000-0000-000000000004',
      depots.record_scenario_start('cccccccc-0000-0000-0000-000000000004', 9905, timestamptz '2031-06-02 10:00:00+00'),
      timestamptz '2031-06-02 10:00:01+00');
  END LOOP;
END $$;
SELECT pg_temp.check(pg_temp.sqlstate_of($$SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000004', 9905, timestamptz '2031-06-02 11:00:00+00')$$) = '54000'
  AND pg_temp.sqlstate_of($$SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000004', 9905, timestamptz '2031-06-03 11:00:00+00')$$) IS NULL,
  'start rate limit: 21st start on a Berlin day -> 54000, next day allowed');

\o
\echo 'scenarios.sql: ALL PASS'
ROLLBACK;
