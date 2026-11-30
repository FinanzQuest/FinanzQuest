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
INSERT INTO depots.scenario_events (scenario_id, event_date, title) VALUES
  (9905, '2031-03-03', 'Early news'), (9905, '2031-03-20', 'Late news');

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
SELECT pg_temp.check(jsonb_array_length(:'st'::jsonb -> 'events') = 1
  AND (:'st'::jsonb #>> '{events,0,title}') = 'Early news',
  'state: events up to the current day only (the day-19 event is hidden at day 2)');
SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000002', :run_a, 1, timestamptz '2031-06-01 12:00:25+00') AS st \gset
SELECT pg_temp.check(jsonb_array_length(:'st'::jsonb -> 'days') = 1 AND (:'st'::jsonb #>> '{days,0,day_index}')::int = 2,
  'state: p_after_index returns only newer days');

-- pause freezes the clock, resume continues
SELECT depots.record_scenario_pause('cccccccc-0000-0000-0000-000000000002', :run_a, true, timestamptz '2031-06-01 12:00:25+00');
SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000002', :run_a, NULL, timestamptz '2031-06-01 12:16:40+00') AS st \gset
SELECT pg_temp.check((:'st'::jsonb #>> '{run,day_index}')::int = 2 AND (:'st'::jsonb #>> '{run,paused}')::boolean
  AND jsonb_array_length(:'st'::jsonb -> 'days') = 3 AND (:'st'::jsonb #> '{run,next_day_in}') = 'null'::jsonb,
  'pause: clock frozen while paused');
-- trades are allowed while paused, filled at the close of the day on screen (day 2 = 102)
SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', :run_a, 'sell', NULL, 1, timestamptz '2031-06-01 12:16:40+00') AS tr \gset
SELECT pg_temp.check((:'tr'::jsonb ->> 'price')::numeric = 102 AND (:'tr'::jsonb ->> 'day_index')::int = 2
  AND (:'tr'::jsonb ->> 'virtual_cash')::numeric = 5102 AND (:'tr'::jsonb ->> 'units_held')::numeric = 49
  AND (SELECT resumed_at IS NULL FROM depots.scenario_runs WHERE id = :run_a),
  'trade while paused: allowed, fills at the current day close, run stays paused');
SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000002', :run_a, 'buy', 102, NULL, timestamptz '2031-06-01 12:16:41+00');
SELECT pg_temp.check((SELECT virtual_cash = 5000 AND units = 50 FROM depots.scenario_runs WHERE id = :run_a),
  'trade while paused: buy back restores the position');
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
  AND (SELECT count(*) FROM depots.scenario_trades WHERE run_id = :run_a) = 4,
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
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000002', 'SELECT count(*) FROM depots.scenario_trades') = 6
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


-- events never beyond the current day; at day 0 none, at day 19 both
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000003', 9905, timestamptz '2031-06-01 12:01:00+00') AS run_c \gset
SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000003', :run_c, NULL, timestamptz '2031-06-01 12:01:05+00') AS st \gset
SELECT pg_temp.check(jsonb_array_length(:'st'::jsonb -> 'events') = 0, 'events: none before the first event date (day 0)');
SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000003', :run_c, NULL, timestamptz '2031-06-01 12:04:10+00') AS st \gset
SELECT pg_temp.check(jsonb_array_length(:'st'::jsonb -> 'events') = 2
  AND (:'st'::jsonb #>> '{events,1,title}') = 'Late news', 'events: appear once their date is reached (day 19)');

-- a trade or pause toggle at/past the last day is rejected; the state read then
-- marks the run finished (the rejection itself rolls back)
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000004', 9905, timestamptz '2031-09-01 12:00:00+00') AS run_d \gset
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000004', %s, 'buy', 1, NULL, timestamptz '2031-09-01 12:05:00+00')$$, :run_d)) = '22023'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_pause('cccccccc-0000-0000-0000-000000000004', %s, true, timestamptz '2031-09-01 12:05:00+00')$$, :run_d)) = '22023'
  AND (SELECT count(*) FROM depots.scenario_trades WHERE run_id = :run_d) = 1,
  'trade and pause at the end of the clock -> 22023, nothing changes');
SELECT depots.read_scenario_state('cccccccc-0000-0000-0000-000000000004', :run_d, 28, timestamptz '2031-09-01 12:05:00+00') AS st \gset
SELECT pg_temp.check((:'st'::jsonb #>> '{run,status}') = 'finished', 'state read after the end marks the run finished');

-- ===========================================================================
-- Evaluation and rewards (step 3). Scenario 9906 on a synthetic crash asset:
-- 100 for days 0-9, falling to 70 (day 19), recovering to 110 (day 29).
-- Fully invested at the start (start_exposure 1). Rules: exposure_band
-- 03-05..03-20 in [0.5,1], no_sell 03-10..03-15. min_return 0, bonus at 0.8,
-- base reward 100, bonus 50. 10 s/day.
-- ===========================================================================
INSERT INTO auth.users (id) VALUES
  ('cccccccc-0000-0000-0000-000000000005'),
  ('cccccccc-0000-0000-0000-000000000006');
INSERT INTO api.assets (id, symbol, name, asset_type) VALUES (990003, 'SCEN_TEST_C', 'Scenario crash asset', 'stock');
INSERT INTO api.asset_prices (asset_id, tstamp, open, close)
SELECT 990003, DATE '2031-03-01' + g, 100,
       CASE WHEN g <= 9 THEN 100 WHEN g <= 19 THEN 100 - 3 * (g - 9) ELSE 70 + 4 * (g - 19) END
FROM generate_series(0, 29) g;
INSERT INTO depots.scenarios (id, title, asset_id, start_date, end_date, seconds_per_day, start_exposure,
                              reward_virtual_cash, bonus_virtual_cash)
OVERRIDING SYSTEM VALUE VALUES (9906, 'Crash', 990003, '2031-03-01', '2031-03-30', 10, 1, 100, 50);
INSERT INTO depots.scenario_rules (scenario_id, kind, from_date, to_date, min_value, max_value, feedback_ok, feedback_fail) VALUES
  (9906, 'exposure_band', '2031-03-05', '2031-03-20', 0.5, 1, 'stayed invested', 'left the market'),
  (9906, 'no_sell',       '2031-03-10', '2031-03-15', NULL, NULL, 'did not panic', 'panic sale');
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT depots.publish_scenario(9906);
RESET ROLE;
INSERT INTO depots.depots (id, created, cash, cash_start, users) OVERRIDING SYSTEM VALUE VALUES
  (9906001, now(), 1000, 1000, ARRAY['cccccccc-0000-0000-0000-000000000005'::uuid]),
  (9906002, now(), 1000, 1000, ARRAY['cccccccc-0000-0000-0000-000000000006'::uuid]);

-- holder: buys everything on day 0 and sits through the crash
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000005', 9906, timestamptz '2031-07-01 12:00:00+00') AS run_h \gset
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000005', %s, NULL, timestamptz '2031-07-01 12:01:40+00')$$, :run_h)) = '22023'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000005', %s, 9906001, timestamptz '2031-07-01 12:01:40+00')$$, :run_h)) = '22023'
  AND (SELECT status = 'running' AND strategy_score IS NULL FROM depots.scenario_runs WHERE id = :run_h),
  'finish before the last day -> 22023, run untouched');
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000005', %s, 9906002, timestamptz '2031-07-01 12:05:00+00')$$, :run_h)) = '42501'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000006', %s, NULL, timestamptz '2031-07-01 12:05:00+00')$$, :run_h)) = '42501'
  AND pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_finish(NULL, %s, NULL, timestamptz '2031-07-01 12:05:00+00')$$, :run_h)) = '42501'
  AND NOT EXISTS (SELECT 1 FROM depots.scenario_rewards),
  'finish with a foreign depot, as a foreign user, or not logged in -> 42501, nothing paid');
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.read_scenario_result('cccccccc-0000-0000-0000-000000000005', %s)$$, :run_h)) = '22023',
  'result of a run that is not finished -> 22023');

-- finish without depot: rewards earned but pending
SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000005', :run_h, NULL, timestamptz '2031-07-01 12:05:00+00') AS fin \gset
SELECT pg_temp.check((:'fin'::jsonb ->> 'strategy_score')::numeric = 1
  AND abs((:'fin'::jsonb ->> 'return')::numeric - 0.1) < 1e-9
  AND jsonb_array_length(:'fin'::jsonb -> 'earned') = 2
  AND (:'fin'::jsonb ->> 'paid_amount')::numeric = 0 AND (:'fin'::jsonb ->> 'pending_amount')::numeric = 150
  AND (SELECT status = 'finished' AND strategy_score = 1 AND abs(final_value - 11000) < 1e-6 FROM depots.scenario_runs WHERE id = :run_h)
  AND (SELECT count(*) = 2 AND bool_and(paid_at IS NULL AND depot_id IS NULL) FROM depots.scenario_rewards),
  'holder through the crash: base + bonus earned, pending without a depot');
SELECT pg_temp.check((SELECT count(*) FROM depots.transactions WHERE depot_id = 9906001) = 0,
  'no depot -> nothing booked');

-- result: benchmark, rules, series, rewards
SELECT depots.read_scenario_result('cccccccc-0000-0000-0000-000000000005', :run_h) AS res \gset
SELECT pg_temp.check(abs((:'res'::jsonb ->> 'final_value')::numeric - 11000) < 1e-6
  AND abs((:'res'::jsonb ->> 'benchmark_final_value')::numeric - 11000) < 1e-6
  AND jsonb_array_length(:'res'::jsonb -> 'series') = 30
  AND abs((:'res'::jsonb #>> '{series,15,value}')::numeric - 8200) < 1e-6
  AND (SELECT bool_and((r ->> 'passed')::boolean) FROM jsonb_array_elements(:'res'::jsonb -> 'rules') r)
  AND (:'res'::jsonb #>> '{rules,0,feedback}') = 'stayed invested'
  AND jsonb_array_length(:'res'::jsonb -> 'rewards') = 2,
  'result: value and benchmark series, per-rule feedback_ok, rewards listed');
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.read_scenario_result('cccccccc-0000-0000-0000-000000000006', %s)$$, :run_h)) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000006', format('SELECT depots.get_scenario_result(%s)', :run_h)) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000005', format('SELECT depots.get_scenario_result(%s)', :run_h)) IS NULL,
  'result: foreign run -> 42501, owner via wrapper ok');

-- a later finish with a depot pays the pending rewards as movements
SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000005', :run_h, 9906001, timestamptz '2031-07-01 12:06:00+00') AS fin \gset
SELECT pg_temp.check((:'fin'::jsonb ->> 'paid_amount')::numeric = 150 AND (:'fin'::jsonb ->> 'pending_amount')::numeric = 0
  AND jsonb_array_length(:'fin'::jsonb -> 'earned') = 0
  AND (SELECT count(*) = 2 AND bool_and(type = 'movement' AND user_id = 'cccccccc-0000-0000-0000-000000000005')
       AND sum(amount) = 150 FROM depots.transactions WHERE depot_id = 9906001)
  AND (SELECT bool_and(paid_at IS NOT NULL AND depot_id = 9906001 AND transaction_id IS NOT NULL) FROM depots.scenario_rewards)
  AND (SELECT cash FROM depots.depots WHERE id = 9906001) = 1150,
  'pending rewards paid into the depot on a later finish (movement transactions)');

-- second finish and a fresh run pay nothing more
SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000005', :run_h, 9906001, timestamptz '2031-07-01 12:07:00+00') AS fin \gset
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000005', 9906, timestamptz '2031-07-02 12:00:00+00') AS run_h2 \gset
SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000005', :run_h2, 9906001, timestamptz '2031-07-02 12:05:00+00') AS fin2 \gset
SELECT pg_temp.check((:'fin'::jsonb ->> 'paid_amount')::numeric = 0 AND (:'fin2'::jsonb ->> 'paid_amount')::numeric = 0
  AND jsonb_array_length(:'fin2'::jsonb -> 'earned') = 0
  AND (SELECT count(*) FROM depots.scenario_rewards) = 2
  AND (SELECT count(*) FROM depots.transactions WHERE depot_id = 9906001) = 2
  AND (SELECT cash FROM depots.depots WHERE id = 9906001) = 1150,
  'second finish and a repeated run pay nothing more (once per user/scenario/kind)');

-- panic seller: sells everything on day 12 (close 91) -> loss, low score
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000006', 9906, timestamptz '2031-07-03 12:00:00+00') AS run_p \gset
SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000006', :run_p, 'sell', NULL, NULL, timestamptz '2031-07-03 12:02:05+00');
SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000006', :run_p, 9906002, timestamptz '2031-07-03 12:06:00+00') AS fin \gset
SELECT pg_temp.check((:'fin'::jsonb ->> 'strategy_score')::numeric = 0.25
  AND abs((:'fin'::jsonb ->> 'return')::numeric - (-0.09)) < 1e-9
  AND jsonb_array_length(:'fin'::jsonb -> 'earned') = 0 AND (:'fin'::jsonb ->> 'paid_amount')::numeric = 0
  AND NOT EXISTS (SELECT 1 FROM depots.scenario_rewards WHERE user_id = 'cccccccc-0000-0000-0000-000000000006')
  AND NOT EXISTS (SELECT 1 FROM depots.transactions WHERE depot_id = 9906002),
  'panic seller: no bonus (score 0.25), loss below min_return -> no base either');
SELECT depots.read_scenario_result('cccccccc-0000-0000-0000-000000000006', :run_p) AS res \gset
SELECT pg_temp.check((SELECT bool_and(NOT (r ->> 'passed')::boolean) FROM jsonb_array_elements(:'res'::jsonb -> 'rules') r)
  AND (:'res'::jsonb #>> '{rules,1,feedback}') = 'panic sale'
  AND (:'res'::jsonb #>> '{rules,0,compliance}')::numeric = 0.5
  AND abs((:'res'::jsonb ->> 'benchmark_return')::numeric - 0.1) < 1e-9,
  'panic seller: per-rule feedback_fail, benchmark is buy-and-hold');

-- abandoned runs cannot finish; workers stay internal
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000006', 9906, timestamptz '2031-07-04 12:00:00+00') AS run_x \gset
SELECT depots.record_scenario_abandon('cccccccc-0000-0000-0000-000000000006', :run_x, timestamptz '2031-07-04 12:00:10+00');
SELECT pg_temp.check(pg_temp.sqlstate_of(format($$SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000006', %s, NULL, timestamptz '2031-07-04 12:10:00+00')$$, :run_x)) = '22023'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000005', format('SELECT depots.evaluate_scenario_run(%s)', :run_h)) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000005', format('SELECT depots.record_scenario_finish(auth.uid(), %s, NULL, now())', :run_h)) = '42501'
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000005', format('SELECT depots.finish_scenario_run(%s, 9906002)', :run_h)) = '42501',
  'abandoned run cannot finish; workers have no client EXECUTE; wrapper checks depot membership');

-- =============================================================================
-- Admin editor: atomic save_scenario and run counts
-- =============================================================================
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000005',
  $$SELECT depots.save_scenario('{"title":"x","asset_id":990001,"start_date":"2031-03-01","end_date":"2031-03-30"}', '[]', '[]')$$) = '42501',
  'non-admin cannot save_scenario');

SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT depots.save_scenario(
  '{"title":"Saved","asset_id":990001,"start_date":"2031-03-01","end_date":"2031-03-30","seconds_per_day":2,"start_exposure":0.5}',
  '[{"kind":"exposure_band","from_date":"2031-03-05","to_date":"2031-03-20","min_value":0.5,"max_value":1,"feedback_ok":"ok"}]',
  '[{"event_date":"2031-03-05","title":"News","source_url":""}]') AS sid \gset
-- update replaces rules and events
SELECT depots.save_scenario(
  json_build_object('id', :sid, 'title', 'Saved 2', 'asset_id', 990001, 'start_date', '2031-03-01', 'end_date', '2031-03-30',
                    'seconds_per_day', 2, 'virtual_start_cash', 5000, 'start_exposure', 0.5, 'min_return', 0,
                    'min_bonus_score', 0.8, 'reward_virtual_cash', 10, 'bonus_virtual_cash', 5)::jsonb,
  '[{"kind":"no_sell","from_date":"2031-03-05","to_date":"2031-03-10"},{"kind":"no_sell","from_date":"2031-03-11","to_date":"2031-03-12"}]',
  '[]') AS sid2 \gset
RESET ROLE;
SELECT pg_temp.check(:sid = :sid2
  AND (SELECT title = 'Saved 2' AND virtual_start_cash = 5000 AND status = 'draft' FROM depots.scenarios WHERE id = :sid)
  AND (SELECT count(*) FROM depots.scenario_rules WHERE scenario_id = :sid) = 2
  AND (SELECT count(*) FROM depots.scenario_events WHERE scenario_id = :sid) = 0,
  'admin save_scenario creates and updates a draft, replacing rules and events');

-- invalid input rolls the whole save back
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001',
  format($$SELECT depots.save_scenario('{"id":%s,"title":"Broken","asset_id":990001,"start_date":"2031-03-01","end_date":"2031-03-30","seconds_per_day":2,"virtual_start_cash":5000,"start_exposure":0.5,"min_return":0,"min_bonus_score":0.8,"reward_virtual_cash":0,"bonus_virtual_cash":0}',
    '[{"kind":"exposure_band","from_date":"2031-03-05","to_date":"2031-03-10","min_value":0.9,"max_value":0.1}]', '[]')$$, :sid)) = '23514'
  AND (SELECT title FROM depots.scenarios WHERE id = :sid) = 'Saved 2'
  AND (SELECT count(*) FROM depots.scenario_rules WHERE scenario_id = :sid) = 2,
  'invalid rule aborts save_scenario atomically (scenario and rules unchanged)');

-- run counts: admin sees foreign runs, a student only their own
SELECT pg_temp.check(
  pg_temp.count_as('cccccccc-0000-0000-0000-000000000001', 'SELECT count(*) FROM depots.scenario_runs')
    = (SELECT count(*) FROM depots.scenario_runs)
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000001', 'SELECT count(DISTINCT user_id) FROM depots.scenario_runs') >= 2
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000005',
        $$SELECT count(*) FROM depots.scenario_runs WHERE user_id <> 'cccccccc-0000-0000-0000-000000000005'$$) = 0
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000005', 'SELECT count(*) FROM depots.scenario_runs') > 0,
  'admin counts all scenario_runs, a student sees only their own');

-- ===========================================================================
-- Review fixes: rule moves, event kind, reward gates, run counts
-- ===========================================================================
-- (5) a rule cannot be moved from a draft into a published scenario
SELECT pg_temp.check(pg_temp.sqlstate_of(format(
  'UPDATE depots.scenario_rules SET scenario_id = 9906 WHERE id = (SELECT min(id) FROM depots.scenario_rules WHERE scenario_id = %s)', :sid)) = '55000'
  AND (SELECT count(*) FROM depots.scenario_rules WHERE scenario_id = :sid) = 2,
  'rules guard: moving a rule into a published scenario -> 55000');

-- (6) event kind survives save_scenario; default news
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT depots.save_scenario(
  json_build_object('id', :sid, 'title', 'Saved 3', 'asset_id', 990001, 'start_date', '2031-03-01', 'end_date', '2031-03-30',
                    'seconds_per_day', 2, 'virtual_start_cash', 5000, 'start_exposure', 0.5, 'min_return', 0,
                    'min_bonus_score', 0.8, 'reward_virtual_cash', 10, 'bonus_virtual_cash', 5)::jsonb,
  '[]',
  '[{"event_date":"2031-03-05","title":"M","kind":"macro"},{"event_date":"2031-03-06","title":"C","kind":"company"},{"event_date":"2031-03-07","title":"N"}]') AS sid3 \gset
RESET ROLE;
SELECT pg_temp.check((SELECT string_agg(kind, ',' ORDER BY event_date) FROM depots.scenario_events WHERE scenario_id = :sid3) = 'macro,company,news',
  'save_scenario keeps the event kind (default news)');

-- (7) min_bonus_score must be > 0
SELECT pg_temp.check(pg_temp.sqlstate_of(
  $$INSERT INTO depots.scenarios (title, asset_id, start_date, end_date, min_bonus_score) VALUES ('x', 990001, '2031-03-01', '2031-03-30', 0)$$) = '23514',
  'min_bonus_score = 0 is rejected');

-- (7) reward gates. 9907: start_exposure 0, min_return -0.5 (so only the trade gate matters),
-- no rules. 9908: fully invested, min_return 0.1 = the exact return of holding.
INSERT INTO depots.scenarios (id, title, asset_id, start_date, end_date, seconds_per_day, start_exposure,
                              min_return, reward_virtual_cash, bonus_virtual_cash)
OVERRIDING SYSTEM VALUE VALUES
  (9907, 'Passive', 990003, '2031-03-01', '2031-03-30', 10, 0, -0.5, 100, 50),
  (9908, 'Strict',  990003, '2031-03-01', '2031-03-30', 10, 1, 0.1, 100, 50);
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT depots.publish_scenario(9907);
SELECT depots.publish_scenario(9908);
RESET ROLE;
DELETE FROM depots.scenario_rewards;

-- passive (no trade, start_exposure 0): no base reward; no rules: no bonus
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000005', 9907, timestamptz '2031-08-01 12:00:00+00') AS run_np \gset
SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000005', :run_np, NULL, timestamptz '2031-08-01 12:05:00+00') AS fin \gset
SELECT pg_temp.check(jsonb_array_length(:'fin'::jsonb -> 'earned') = 0
  AND NOT EXISTS (SELECT 1 FROM depots.scenario_rewards WHERE scenario_id = 9907),
  'doing nothing with start_exposure 0 earns neither base nor bonus');

-- trader (buys on day 0, +10%): base earned, bonus not (no rules)
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000006', 9907, timestamptz '2031-08-02 12:00:00+00') AS run_tr \gset
SELECT depots.record_scenario_trade('cccccccc-0000-0000-0000-000000000006', :run_tr, 'buy', NULL, NULL, timestamptz '2031-08-02 12:00:01+00');
SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000006', :run_tr, NULL, timestamptz '2031-08-02 12:05:00+00') AS fin \gset
SELECT pg_temp.check((:'fin'::jsonb #>> '{earned,0,kind}') = 'base' AND jsonb_array_length(:'fin'::jsonb -> 'earned') = 1
  AND (SELECT count(*) FROM depots.scenario_rewards WHERE scenario_id = 9907 AND kind = 'bonus') = 0,
  'a user trade earns the base reward; no rules -> no bonus');

-- return exactly min_return: strict > means no base
SELECT depots.record_scenario_start('cccccccc-0000-0000-0000-000000000005', 9908, timestamptz '2031-08-03 12:00:00+00') AS run_eq \gset
SELECT depots.record_scenario_finish('cccccccc-0000-0000-0000-000000000005', :run_eq, NULL, timestamptz '2031-08-03 12:05:00+00') AS fin \gset
SELECT pg_temp.check(abs((:'fin'::jsonb ->> 'return')::numeric - 0.1) < 1e-9
  AND jsonb_array_length(:'fin'::jsonb -> 'earned') = 0,
  'return equal to min_return earns no base reward (strict)');

-- (8) run counts: admin only, grouped
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000005', 'SELECT * FROM depots.scenario_run_counts()') = '42501'
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000001', 'SELECT count(*) FROM depots.scenario_run_counts()')
      = (SELECT count(DISTINCT scenario_id) FROM depots.scenario_runs)
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000001', 'SELECT sum(runs) FROM depots.scenario_run_counts()')
      = (SELECT count(*) FROM depots.scenario_runs)
  AND pg_temp.count_as('cccccccc-0000-0000-0000-000000000001', 'SELECT runs FROM depots.scenario_run_counts() WHERE scenario_id = 9907') = 2,
  'scenario_run_counts: admin only, grouped per scenario');

-- ---------------------------------------------------------------------------
-- (9) restore and delete (2026-12-21): archived -> draft while unplayed;
-- admins delete in any status, runs / trades / rewards cascade
-- ---------------------------------------------------------------------------
SELECT coalesce(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET status = 'archived' WHERE id = 9902$$), 'ok') AS st1 \gset
SELECT coalesce(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET status = 'draft' WHERE id = 9902$$), 'ok') AS st2 \gset
SELECT pg_temp.check(:'st1' = 'ok' AND :'st2' = 'ok'
  AND (SELECT status = 'draft' AND published_at IS NULL FROM depots.scenarios WHERE id = 9902),
  'an unplayed archived scenario can be restored to draft');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET status = 'archived' WHERE id = 9905$$) IS NULL
  AND pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$UPDATE depots.scenarios SET status = 'draft' WHERE id = 9905$$) = '55000',
  'an archived scenario with runs cannot go back to draft');
SELECT pg_temp.check(pg_temp.as_user('cccccccc-0000-0000-0000-000000000005', $$DELETE FROM depots.scenarios WHERE id = 9907$$) IS NULL
  AND EXISTS (SELECT 1 FROM depots.scenarios WHERE id = 9907),
  'a student delete matches no row (RLS)');
SELECT (SELECT count(*) FROM depots.scenario_runs WHERE scenario_id IN (9905, 9907)) > 0
   AND (SELECT count(*) FROM depots.scenario_rewards WHERE scenario_id = 9907) > 0 AS has_deps \gset
SELECT coalesce(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$DELETE FROM depots.scenarios WHERE id = 9907$$), 'ok') AS st1 \gset
SELECT coalesce(pg_temp.as_user('cccccccc-0000-0000-0000-000000000001', $$DELETE FROM depots.scenarios WHERE id = 9905$$), 'ok') AS st2 \gset
SELECT pg_temp.check(:'has_deps'::boolean AND :'st1' = 'ok' AND :'st2' = 'ok'
  AND NOT EXISTS (SELECT 1 FROM depots.scenarios WHERE id IN (9905, 9907))
  AND NOT EXISTS (SELECT 1 FROM depots.scenario_runs WHERE scenario_id IN (9905, 9907))
  AND NOT EXISTS (SELECT 1 FROM depots.scenario_rewards WHERE scenario_id IN (9905, 9907))
  AND NOT EXISTS (SELECT 1 FROM depots.scenario_days WHERE scenario_id IN (9905, 9907)),
  'admin deletes published and archived scenarios; runs, rewards and days cascade');

\o
\echo 'scenarios.sql: ALL PASS'
ROLLBACK;
