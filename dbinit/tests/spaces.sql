-- =============================================================================
-- tests/spaces.sql — space tables, RLS and helpers (spaces core)
-- -----------------------------------------------------------------------------
-- The public space, users.current_space_id (member / no membership / guest /
-- anon), users.can_manage_space (platform admin / space admin / stranger),
-- read policies on the space tables, no client writes, depots.space_id via
-- new_depot_for_user, depots.can_manage_depot / is_depot_visible and
-- users.asset_allowed_in_space. Tried as the client (role authenticated or
-- anon with JWT claims, as PostgREST runs it).
--
-- One transaction, ROLLs BACK. Needs seeded api.assets ids 1 and 2.
--
--     psql -d postgres -f dbinit/tests/spaces.sql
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

-- run p_sql as the given user (NULL = anon); TRUE if it raises
CREATE FUNCTION pg_temp.as_user(p_uid uuid, p_sql text) RETURNS boolean
LANGUAGE plpgsql AS $$
DECLARE v boolean;
BEGIN
  IF p_uid IS NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    EXECUTE 'SET LOCAL ROLE anon';
  ELSE
    PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    EXECUTE 'SET LOCAL ROLE authenticated';
  END IF;
  v := pg_temp.raises(p_sql);
  EXECUTE 'RESET ROLE';
  RETURN v;
END $$;

-- the single value p_sql returns, run as the given user (NULL = anon)
CREATE FUNCTION pg_temp.val(p_uid uuid, p_sql text) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE v text;
BEGIN
  IF p_uid IS NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    EXECUTE 'SET LOCAL ROLE anon';
  ELSE
    PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    EXECUTE 'SET LOCAL ROLE authenticated';
  END IF;
  EXECUTE p_sql INTO v;
  EXECUTE 'RESET ROLE';
  RETURN v;
END $$;

-- ---------------------------------------------------------------------------
-- The public space
-- ---------------------------------------------------------------------------
SELECT pg_temp.check((SELECT count(*) FROM users.spaces WHERE is_public) = 1,
  'exactly one public space');
SELECT pg_temp.check(users.public_space_id() = (SELECT id FROM users.spaces WHERE is_public),
  'public_space_id returns it');
SELECT pg_temp.check(pg_temp.raises($$INSERT INTO users.spaces (name, is_public) VALUES ('Zweiter', true)$$),
  'a second public space is rejected');
SELECT pg_temp.check(pg_temp.raises($$UPDATE users.spaces SET archived_at = now() WHERE is_public$$),
  'the public space cannot be archived');
SELECT pg_temp.check(pg_temp.raises($$INSERT INTO users.spaces (name) VALUES ('  Klasse ')$$)
                 AND pg_temp.raises($$INSERT INTO users.spaces (name, allowed_email_domains) VALUES ('K', '{"@schule.de"}')$$)
                 AND pg_temp.raises($$INSERT INTO users.spaces (name, allowed_email_domains) VALUES ('K', '{"Schule.de"}')$$)
                 AND NOT pg_temp.raises($$INSERT INTO users.spaces (name, allowed_email_domains) VALUES ('K', '{"schule.de","gym-x.bayern.de"}')$$),
  'space name must be trimmed, domains lowercase without @');

-- ---------------------------------------------------------------------------
-- Fixture: space S1 (allowlist: asset 1) with member A and admin T (not a
-- member); space S2 (blocklist: asset 1) with admin X; B without membership,
-- guest G, platform admin P.
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (id, is_anonymous) VALUES
  ('dddddddd-0000-0000-0000-00000000000a', false),
  ('dddddddd-0000-0000-0000-00000000000b', false),
  ('dddddddd-0000-0000-0000-000000000006', true),
  ('dddddddd-0000-0000-0000-00000000000f', false),
  ('dddddddd-0000-0000-0000-000000000001', false),
  ('dddddddd-0000-0000-0000-000000000002', false);
INSERT INTO users.special_roles (user_id, user_role) VALUES ('dddddddd-0000-0000-0000-000000000001', 'admin');

INSERT INTO users.spaces (id, name, asset_list_mode) OVERRIDING SYSTEM VALUE VALUES
  (990001, 'Klasse 1', 'allowlist'),
  (990002, 'Klasse 2', 'blocklist');
INSERT INTO users.space_asset_list (space_id, asset_id) VALUES (990001, 1), (990002, 1);
INSERT INTO users.space_memberships (user_id, space_id) VALUES ('dddddddd-0000-0000-0000-00000000000a', 990001);
INSERT INTO users.space_admins (space_id, user_id, is_owner) VALUES
  (990001, 'dddddddd-0000-0000-0000-00000000000f', true),
  (990002, 'dddddddd-0000-0000-0000-000000000002', true),
  -- an admin row on the public space grants nothing
  (users.public_space_id(), 'dddddddd-0000-0000-0000-00000000000f', false);
INSERT INTO users.space_invites (space_id) VALUES (990001), (990002);
INSERT INTO users.space_creation_keys (key_id, minted_by) VALUES
  ('dddddddd-1111-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000001');

\set a '''dddddddd-0000-0000-0000-00000000000a'''
\set b '''dddddddd-0000-0000-0000-00000000000b'''
\set g '''dddddddd-0000-0000-0000-000000000006'''
\set t '''dddddddd-0000-0000-0000-00000000000f'''
\set p '''dddddddd-0000-0000-0000-000000000001'''
\set x '''dddddddd-0000-0000-0000-000000000002'''

-- ---------------------------------------------------------------------------
-- current_space_id
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.val(:a, 'SELECT users.current_space_id()')::bigint = 990001,
  'current_space_id: member -> their space');
SELECT pg_temp.check(pg_temp.val(:b, 'SELECT users.current_space_id()')::bigint = users.public_space_id(),
  'current_space_id: no membership -> public space');
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT users.current_space_id()')::bigint = users.public_space_id(),
  'current_space_id: space admin without membership -> public space');
SELECT pg_temp.check(pg_temp.val(:g, 'SELECT users.current_space_id()')::bigint = users.public_space_id(),
  'current_space_id: guest -> public space');
-- anon has no USAGE on schema users; definer callers (is_depot_visible, views)
-- evaluate current_space_id with anon's claims, i.e. without a sub
SELECT set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
SELECT pg_temp.check(users.current_space_id() = users.public_space_id(),
  'current_space_id: anon (no sub) -> public space');

SELECT pg_temp.check(NOT has_function_privilege('authenticated', 'users.space_of(uuid)', 'EXECUTE')
                 AND NOT has_function_privilege('anon', 'users.space_of(uuid)', 'EXECUTE')
                 AND pg_temp.as_user(:a, $$SELECT users.space_of('dddddddd-0000-0000-0000-00000000000b')$$),
  'space_of is internal: no client EXECUTE');

-- ---------------------------------------------------------------------------
-- can_manage_space
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.val(:p, 'SELECT users.can_manage_space(990001) AND users.can_manage_space(990002) AND users.can_manage_space(users.public_space_id())')::boolean,
  'can_manage_space: platform admin manages every space incl. public');
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT users.can_manage_space(990001)')::boolean,
  'can_manage_space: space admin manages own space');
SELECT pg_temp.check(NOT pg_temp.val(:t, 'SELECT users.can_manage_space(990002)')::boolean,
  'can_manage_space: space admin cannot manage another space');
SELECT pg_temp.check(NOT pg_temp.val(:t, 'SELECT users.can_manage_space(users.public_space_id())')::boolean,
  'can_manage_space: public space is platform-admin only (even with an admin row)');
SELECT pg_temp.check(NOT pg_temp.val(:x, 'SELECT users.can_manage_space(990001)')::boolean
                 AND NOT pg_temp.val(:a, 'SELECT users.can_manage_space(990001)')::boolean
                 AND NOT pg_temp.val(:b, 'SELECT users.can_manage_space(users.public_space_id())')::boolean,
  'can_manage_space: strangers and plain members cannot');
SELECT pg_temp.check(NOT pg_temp.val(:p, 'SELECT users.can_manage_space(NULL) OR users.can_manage_space(-1)')::boolean,
  'can_manage_space: FALSE for NULL / unknown ids');
SELECT pg_temp.check(NOT has_function_privilege('anon', 'users.can_manage_space(bigint)', 'EXECUTE'),
  'anon cannot call can_manage_space');

-- ---------------------------------------------------------------------------
-- Read policies
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.val(:a, 'SELECT array_agg(id ORDER BY id)::text FROM users.spaces') = '{990001}',
  'member sees only their own space');
SELECT pg_temp.check(pg_temp.val(:b, 'SELECT array_agg(id ORDER BY id) = ARRAY[users.public_space_id()] FROM users.spaces')::boolean,
  'user without membership sees only the public space');
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT array_agg(id ORDER BY id) = ARRAY[users.public_space_id(), 990001] FROM users.spaces')::boolean,
  'space admin sees own (public) space and the managed space');
SELECT pg_temp.check(pg_temp.val(:p, 'SELECT count(*) FROM users.spaces WHERE id IN (990001, 990002)')::int = 2,
  'platform admin sees every space');

SELECT pg_temp.check(pg_temp.val(:t, 'SELECT count(*) FROM users.space_invites')::int = 1
                 AND pg_temp.val(:a, 'SELECT count(*) FROM users.space_invites')::int = 0
                 AND pg_temp.val(:x, 'SELECT count(*) FROM users.space_invites WHERE space_id = 990001')::int = 0,
  'invite codes: only managers of the space');

SELECT pg_temp.check(pg_temp.val(:a, 'SELECT count(*) FROM users.space_memberships')::int = 1
                 AND pg_temp.val(:t, $$SELECT count(*) FROM users.space_memberships WHERE user_id = 'dddddddd-0000-0000-0000-00000000000a'$$)::int = 1
                 AND pg_temp.val(:x, 'SELECT count(*) FROM users.space_memberships')::int = 0
                 AND pg_temp.val(:b, 'SELECT count(*) FROM users.space_memberships')::int = 0,
  'memberships: own row, and managers of the space');

SELECT pg_temp.check(pg_temp.val(:t, 'SELECT count(*) FROM users.space_admins')::int = 2
                 AND pg_temp.val(:x, 'SELECT count(*) FROM users.space_admins WHERE space_id = 990001')::int = 0,
  'space_admins: own rows, and managers of the space');

SELECT pg_temp.check(pg_temp.val(:a, 'SELECT count(*) FROM users.space_asset_list')::int = 1
                 AND pg_temp.val(:b, 'SELECT count(*) FROM users.space_asset_list WHERE space_id IN (990001, 990002)')::int = 0,
  'asset list: own space and managed spaces');

SELECT pg_temp.check(pg_temp.val(:p, 'SELECT count(*) FROM users.space_creation_keys')::int >= 1
                 AND pg_temp.val(:t, 'SELECT count(*) FROM users.space_creation_keys')::int = 0,
  'creation keys: platform admins only');

SELECT pg_temp.check(pg_temp.as_user(NULL, 'SELECT * FROM users.spaces')
                 AND pg_temp.as_user(NULL, 'SELECT * FROM users.space_invites')
                 AND pg_temp.as_user(NULL, 'SELECT * FROM users.space_memberships'),
  'anon cannot read the space tables');

-- ---------------------------------------------------------------------------
-- No client writes (not even platform or space admins)
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(
      pg_temp.as_user(:p, $$INSERT INTO users.spaces (name) VALUES ('Neu')$$)
  AND pg_temp.as_user(:t, $$UPDATE users.spaces SET name = 'X' WHERE id = 990001$$)
  AND pg_temp.as_user(:p, $$DELETE FROM users.spaces WHERE id = 990002$$),
  'spaces: no client insert / update / delete');
SELECT pg_temp.check(
      pg_temp.as_user(:b, $$INSERT INTO users.space_memberships (user_id, space_id) VALUES ('dddddddd-0000-0000-0000-00000000000b', 990001)$$)
  AND pg_temp.as_user(:a, $$UPDATE users.space_memberships SET space_id = 990002$$)
  AND pg_temp.as_user(:a, $$DELETE FROM users.space_memberships$$),
  'space_memberships: no client insert / update / delete');
SELECT pg_temp.check(
      pg_temp.as_user(:x, $$INSERT INTO users.space_admins (space_id, user_id) VALUES (990001, 'dddddddd-0000-0000-0000-000000000002')$$)
  AND pg_temp.as_user(:t, $$UPDATE users.space_admins SET is_owner = true$$)
  AND pg_temp.as_user(:t, $$DELETE FROM users.space_admins$$),
  'space_admins: no client insert / update / delete');
SELECT pg_temp.check(
      pg_temp.as_user(:t, $$INSERT INTO users.space_invites (space_id) VALUES (990002)$$)
  AND pg_temp.as_user(:t, $$UPDATE users.space_invites SET code = 'abc' WHERE space_id = 990001$$)
  AND pg_temp.as_user(:t, $$DELETE FROM users.space_invites$$),
  'space_invites: no client insert / update / delete');
SELECT pg_temp.check(
      pg_temp.as_user(:t, $$INSERT INTO users.space_asset_list (space_id, asset_id) VALUES (990001, 2)$$)
  AND pg_temp.as_user(:t, $$UPDATE users.space_asset_list SET asset_id = 2$$)
  AND pg_temp.as_user(:t, $$DELETE FROM users.space_asset_list$$),
  'space_asset_list: no client insert / update / delete');
SELECT pg_temp.check(
      pg_temp.as_user(:p, $$INSERT INTO users.space_creation_keys (key_id) VALUES (gen_random_uuid())$$)
  AND pg_temp.as_user(:p, $$UPDATE users.space_creation_keys SET revoked_at = now()$$)
  AND pg_temp.as_user(:p, $$DELETE FROM users.space_creation_keys$$),
  'space_creation_keys: no client insert / update / delete');
SELECT pg_temp.check((SELECT name FROM users.spaces WHERE id = 990001) = 'Klasse 1'
                 AND (SELECT count(*) FROM users.space_admins) >= 3,
  'nothing was changed by the attempts');

-- ---------------------------------------------------------------------------
-- depots.space_id, can_manage_depot, is_depot_visible
-- ---------------------------------------------------------------------------
CREATE TEMP TABLE ids (k text PRIMARY KEY, v bigint);
GRANT ALL ON ids TO authenticated, anon;
SELECT pg_temp.check(NOT pg_temp.as_user(:a, $$INSERT INTO ids VALUES ('a', depots.new_depot_for_user('dddddddd-0000-0000-0000-00000000000a'))$$)
                 AND NOT pg_temp.as_user(:b, $$INSERT INTO ids VALUES ('b', depots.new_depot_for_user('dddddddd-0000-0000-0000-00000000000b'))$$),
  'new_depot_for_user still works');
SELECT pg_temp.check((SELECT space_id FROM depots.depots WHERE id = (SELECT v FROM ids WHERE k = 'a')) = 990001
                 AND (SELECT space_id FROM depots.depots WHERE id = (SELECT v FROM ids WHERE k = 'b')) = users.public_space_id(),
  'new_depot_for_user puts the depot in the owner''s space');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM depots.depots WHERE space_id IS NULL),
  'every depot has a space');

\set da '(SELECT v FROM ids WHERE k = ''a'')'
\set db '(SELECT v FROM ids WHERE k = ''b'')'
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT depots.can_manage_depot(' || :'da' || ')')::boolean
                 AND pg_temp.val(:p, 'SELECT depots.can_manage_depot(' || :'da' || ') AND depots.can_manage_depot(' || :'db' || ')')::boolean,
  'can_manage_depot: space admin of the depot''s space, platform admin');
SELECT pg_temp.check(NOT pg_temp.val(:x, 'SELECT depots.can_manage_depot(' || :'da' || ')')::boolean
                 AND NOT pg_temp.val(:a, 'SELECT depots.can_manage_depot(' || :'da' || ')')::boolean
                 AND NOT pg_temp.val(:t, 'SELECT depots.can_manage_depot(' || :'db' || ')')::boolean,
  'can_manage_depot: not other space admins, owners or for public depots');

SELECT pg_temp.check(pg_temp.val(:a, 'SELECT depots.is_depot_visible(' || :'da' || ')')::boolean
                 AND pg_temp.val(:t, 'SELECT depots.is_depot_visible(' || :'da' || ')')::boolean
                 AND pg_temp.val(:p, 'SELECT depots.is_depot_visible(' || :'da' || ')')::boolean,
  'is_depot_visible: member, space admin, platform admin');
SELECT pg_temp.check(NOT pg_temp.val(:b, 'SELECT depots.is_depot_visible(' || :'da' || ')')::boolean
                 AND NOT pg_temp.val(:x, 'SELECT depots.is_depot_visible(' || :'da' || ')')::boolean
                 AND NOT pg_temp.val(NULL, 'SELECT depots.is_depot_visible(' || :'da' || ')')::boolean,
  'is_depot_visible: hidden from other spaces and anon');
SELECT pg_temp.check(pg_temp.val(:b, 'SELECT depots.is_depot_visible(' || :'db' || ')')::boolean
                 AND pg_temp.val(:g, 'SELECT depots.is_depot_visible(' || :'db' || ')')::boolean
                 AND pg_temp.val(NULL, 'SELECT depots.is_depot_visible(' || :'db' || ')')::boolean
                 AND NOT pg_temp.val(:a, 'SELECT depots.is_depot_visible(' || :'db' || ')')::boolean,
  'is_depot_visible: public depots for public users, guests and anon, not for S1 members');

-- ---------------------------------------------------------------------------
-- asset_allowed_in_space
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(users.asset_allowed_in_space(990001, 1) AND NOT users.asset_allowed_in_space(990001, 2),
  'allowlist: only listed assets');
SELECT pg_temp.check(NOT users.asset_allowed_in_space(990002, 1) AND users.asset_allowed_in_space(990002, 2),
  'blocklist: all but listed assets');
UPDATE users.spaces
SET allowed_asset_types = array_remove(enum_range(NULL::AssetType), (SELECT asset_type FROM api.assets WHERE id = 2))
WHERE id = 990002;
SELECT pg_temp.check(NOT users.asset_allowed_in_space(990002, 2),
  'asset types not in allowed_asset_types are not tradable');
SELECT pg_temp.check(users.asset_allowed_in_space(users.public_space_id(), 1)
                 AND users.asset_allowed_in_space(users.public_space_id(), 2),
  'public space allows everything by default');
SELECT pg_temp.check(NOT users.asset_allowed_in_space(-1, 1) AND NOT users.asset_allowed_in_space(990001, -1),
  'unknown space or asset: not allowed');

-- ===========================================================================
-- Scoping (2026-12-16_spaces_scoping.sql)
-- ===========================================================================
-- More fixture: C is a member of S2 with depot dc; ledger rows (a reward and
-- a position in asset 1) and learner stats for A, B and C.
INSERT INTO auth.users (id, is_anonymous) VALUES ('dddddddd-0000-0000-0000-00000000000c', false);
INSERT INTO users.space_memberships (user_id, space_id) VALUES ('dddddddd-0000-0000-0000-00000000000c', 990002);
\set c '''dddddddd-0000-0000-0000-00000000000c'''
SELECT pg_temp.check(NOT pg_temp.as_user(:c, $$INSERT INTO ids VALUES ('c', depots.new_depot_for_user('dddddddd-0000-0000-0000-00000000000c'))$$),
  'S2 member creates a depot');
\set dc '(SELECT v FROM ids WHERE k = ''c'')'
INSERT INTO depots.transactions (depot_id, user_id, asset_id, amount, price, commission, type)
SELECT v, NULL, NULL, 10, NULL, 0, 'movement' FROM ids WHERE k IN ('a', 'b', 'c');
INSERT INTO depots.transactions (depot_id, user_id, asset_id, amount, price, commission, type)
SELECT v, NULL, 1, 1, 10, 0, 'user' FROM ids WHERE k IN ('a', 'b', 'c');
INSERT INTO users.learner_stats (user_id, xp_total) VALUES
  ('dddddddd-0000-0000-0000-00000000000a', 10),
  ('dddddddd-0000-0000-0000-00000000000b', 20),
  ('dddddddd-0000-0000-0000-00000000000c', 30);

-- SQLSTATE of p_sql run as the given user (NULL if it succeeds)
CREATE FUNCTION pg_temp.err_as(p_uid uuid, p_sql text) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE v text;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN EXECUTE p_sql; EXCEPTION WHEN OTHERS THEN v := SQLSTATE || ' ' || SQLERRM; END;
  EXECUTE 'RESET ROLE';
  RETURN v;
END $$;

-- ---------------------------------------------------------------------------
-- depots.depots
-- ---------------------------------------------------------------------------
\set in3 '(' :da ',' :db ',' :dc ')'
SELECT pg_temp.check(pg_temp.val(:a, 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.depots d ON d.id = ids.v') = '{a}',
  'depots: S1 member sees only S1 depots');
SELECT pg_temp.check(pg_temp.val(:c, 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.depots d ON d.id = ids.v') = '{c}',
  'depots: S2 member sees only S2 depots');
SELECT pg_temp.check(pg_temp.val(:b, 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.depots d ON d.id = ids.v') = '{b}'
                 AND pg_temp.val(NULL, 'SELECT array_agg(d.id) FROM depots.depots d WHERE d.id IN ' || :'in3') = (SELECT '{' || v || '}' FROM ids WHERE k = 'b'),
  'depots: public user and anon see only public depots');
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.depots d ON d.id = ids.v') = '{a,b}'
                 AND pg_temp.val(:x, 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.depots d ON d.id = ids.v') = '{b,c}',
  'depots: space admin sees own (public) space and the managed space only');
SELECT pg_temp.check(pg_temp.val(:p, 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.depots d ON d.id = ids.v') = '{a,b,c}',
  'depots: platform admin sees all');

-- ---------------------------------------------------------------------------
-- transactions / holdings / budgets
-- ---------------------------------------------------------------------------
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT array_agg(DISTINCT k ORDER BY k) FROM ids JOIN depots.transactions t ON t.depot_id = ids.v') = '{a}'
                 AND pg_temp.val(:x, 'SELECT array_agg(DISTINCT k ORDER BY k) FROM ids JOIN depots.transactions t ON t.depot_id = ids.v') = '{c}',
  'transactions: space admins see only their space''s ledger');
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT array_agg(DISTINCT k ORDER BY k) FROM ids JOIN depots.holdings h ON h.depot_id = ids.v') = '{a}'
                 AND pg_temp.val(:x, 'SELECT array_agg(DISTINCT k ORDER BY k) FROM ids JOIN depots.holdings h ON h.depot_id = ids.v') = '{c}',
  'holdings: space admins see only their space''s positions');
SELECT pg_temp.check(pg_temp.val(:a, 'SELECT array_agg(DISTINCT k ORDER BY k) FROM ids JOIN depots.transactions t ON t.depot_id = ids.v') = '{a}'
                 AND pg_temp.val(:c, 'SELECT array_agg(DISTINCT k ORDER BY k) FROM ids JOIN depots.holdings h ON h.depot_id = ids.v') = '{c}'
                 AND pg_temp.val(:b, 'SELECT count(*) FROM depots.transactions WHERE depot_id IN (' || :'da' || ',' || :'dc' || ')')::int = 0,
  'transactions / holdings: members see their own, not other spaces''');
SELECT pg_temp.check(pg_temp.val(:p, 'SELECT count(DISTINCT k) FROM ids JOIN depots.transactions t ON t.depot_id = ids.v')::int = 3
                 AND pg_temp.val(:p, 'SELECT count(DISTINCT k) FROM ids JOIN depots.holdings h ON h.depot_id = ids.v')::int = 3,
  'transactions / holdings: platform admin sees all');
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.savings_plans_budget b ON b.depot_id = ids.v') = '{a}',
  'budgets: space admin sees only their space''s budgets');
SELECT pg_temp.check(NOT pg_temp.as_user(:t, 'SELECT depots.change_budget(' || :'da' || ', 300)')
                 AND pg_temp.as_user(:t, 'SELECT depots.change_budget(' || :'dc' || ', 300)'),
  'budgets: space admin changes only their space''s budgets');
SELECT pg_temp.check(pg_temp.err_as(:t, 'SELECT depots.grant_reward(' || :'dc' || ', 5)') LIKE '42501%'
                 AND pg_temp.err_as(:t, 'SELECT depots.grant_reward(' || :'db' || ', 5)') LIKE '42501%'
                 AND pg_temp.err_as(:t, 'SELECT depots.grant_reward(' || :'da' || ', 5)') IS NULL
                 AND pg_temp.err_as(:p, 'SELECT depots.grant_reward(' || :'db' || ', 5)') IS NULL,
  'grant_reward: space admin only in their space (not public), platform admin everywhere');
SELECT pg_temp.check(pg_temp.as_user(:x, 'DELETE FROM depots.depots WHERE id = ' || :'da') OR EXISTS (SELECT 1 FROM depots.depots WHERE id = :da),
  'space admin cannot delete another space''s depot');

-- ---------------------------------------------------------------------------
-- profiles, leaderboard
-- ---------------------------------------------------------------------------
\set profs 'SELECT array_agg(right(user_id::text, 1) ORDER BY user_id) FROM users.profile WHERE user_id IN (''dddddddd-0000-0000-0000-00000000000a'', ''dddddddd-0000-0000-0000-00000000000b'', ''dddddddd-0000-0000-0000-00000000000c'')'
SELECT pg_temp.check(pg_temp.val(:a, :'profs') = '{a}'
                 AND pg_temp.val(:c, :'profs') = '{c}'
                 AND pg_temp.val(:b, :'profs') = '{b}',
  'profiles: users see only their own space');
SELECT pg_temp.check(pg_temp.val(:t, :'profs') = '{a,b}'
                 AND pg_temp.val(:x, :'profs') = '{b,c}',
  'profiles: space admins see their own space and the managed space');
SELECT pg_temp.check(pg_temp.val(:p, :'profs') = '{a,b,c}',
  'profiles: platform admin sees all');

\set lb 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.leaderboard l ON l.id = ids.v'
SELECT pg_temp.check(pg_temp.val(:a, :'lb') = '{a}'
                 AND pg_temp.val(:c, :'lb') = '{c}'
                 AND pg_temp.val(:b, :'lb') = '{b}'
                 AND pg_temp.val(NULL, :'lb') = '{b}',
  'leaderboard: only the reader''s space (anon: public)');
SELECT pg_temp.check(pg_temp.val(:p, :'lb') = '{b}' AND pg_temp.val(:t, :'lb') = '{b}',
  'leaderboard: admins see their own space''s board, not the managed ones');
SELECT pg_temp.check(pg_temp.val(:a, 'SELECT rank FROM depots.leaderboard WHERE id = ' || :'da')::int = 1,
  'leaderboard: ranks within the space');

-- ---------------------------------------------------------------------------
-- learner stats and manager RPCs
-- ---------------------------------------------------------------------------
\set ls 'SELECT array_agg(right(user_id::text, 1) ORDER BY user_id) FROM users.learner_overview WHERE user_id IN (''dddddddd-0000-0000-0000-00000000000a'', ''dddddddd-0000-0000-0000-00000000000b'', ''dddddddd-0000-0000-0000-00000000000c'')'
SELECT pg_temp.check(pg_temp.val(:t, :'ls') = '{a}'
                 AND pg_temp.val(:x, :'ls') = '{c}'
                 AND pg_temp.val(:b, :'ls') = '{b}'
                 AND pg_temp.val(:p, :'ls') = '{a,b,c}',
  'learner stats: self, managers of the learner''s space, platform admin');
SELECT pg_temp.check(pg_temp.val(:t, $$SELECT array_agg(right(user_id::text, 1)) FROM users.space_members_overview(990001)$$) = '{a}'
                 AND pg_temp.val(:p, $$SELECT array_agg(right(user_id::text, 1)) FROM users.space_members_overview(990002)$$) = '{c}',
  'space_members_overview: members of the space');
SELECT pg_temp.check(
  (SELECT depot_ids = ARRAY[(SELECT v FROM ids WHERE k = 'a')] AND total_value > 0 AND xp_total = 10 AND NOT is_space_admin
   FROM users.space_members_overview(990001)),
  'space_members_overview: depots, value and progress');
SELECT pg_temp.check(pg_temp.err_as(:t, 'SELECT * FROM users.space_members_overview(990002)') LIKE '42501%'
                 AND pg_temp.err_as(:x, 'SELECT * FROM users.space_members_overview(990001)') LIKE '42501%'
                 AND pg_temp.err_as(:a, 'SELECT * FROM users.space_members_overview(990001)') LIKE '42501%'
                 AND pg_temp.err_as(:t, 'SELECT * FROM users.space_members_overview(users.public_space_id())') LIKE '42501%',
  'space_members_overview: space admin of A cannot read B (or public); members cannot');
SELECT pg_temp.check(pg_temp.val(:t, $$SELECT array_agg(right(id::text, 1) ORDER BY id) FROM users.admin_overview WHERE id::text LIKE 'dddddddd-%'$$) = '{a}'
                 AND pg_temp.val(:p, $$SELECT count(*) FROM users.admin_overview WHERE id::text LIKE 'dddddddd-%'$$)::int = 6,
  'admin_overview: space admin sees their members, platform admin everyone (no guests)');
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.depot_overview o ON o.id = ids.v') = '{a}'
                 AND pg_temp.val(:p, 'SELECT array_agg(k ORDER BY k) FROM ids JOIN depots.depot_overview o ON o.id = ids.v') = '{a,b,c}',
  'depot_overview: managed spaces only, platform admin all');
SELECT pg_temp.check(pg_temp.err_as(:a, 'SELECT * FROM users.admin_overview') LIKE '42501%'
                 AND pg_temp.err_as(:b, 'SELECT * FROM depots.depot_overview') LIKE '42501%',
  'admin_overview / depot_overview: 42501 for non-managers');
SELECT pg_temp.check(pg_temp.val(:t, 'SELECT user_count || ''/'' || teacher_count || ''/'' || student_count FROM users.stats(990001)') = '1/1/1'
                 AND pg_temp.err_as(:t, 'SELECT * FROM users.stats(990002)') LIKE '42501%'
                 AND pg_temp.err_as(:t, 'SELECT * FROM users.stats(NULL)') LIKE '42501%'
                 AND pg_temp.err_as(:p, 'SELECT * FROM users.stats(NULL)') IS NULL,
  'stats: per managed space; platform-wide for platform admins only');
SELECT pg_temp.check(pg_temp.val(:x, $$SELECT array_agg(right(user_id::text, 1)) FROM users.tutorial_class_overview(990002)$$) = '{c}'
                 AND pg_temp.err_as(:x, 'SELECT * FROM users.tutorial_class_overview(990001)') LIKE '42501%'
                 AND pg_temp.err_as(:x, 'SELECT * FROM users.tutorial_class_lessons(990001)') LIKE '42501%',
  'tutorial class RPCs: own space only');
SELECT pg_temp.check(NOT pg_temp.as_user(:t, $$SELECT depots.new_depot_for_user('dddddddd-0000-0000-0000-00000000000a')$$)
                 AND pg_temp.as_user(:t, $$SELECT depots.new_depot_for_user('dddddddd-0000-0000-0000-00000000000c')$$),
  'new_depot_for_user: space admin for their members only');
SELECT pg_temp.check(to_regprocedure('users.stats()') IS NULL
                 AND to_regprocedure('users.tutorial_class_overview()') IS NULL
                 AND to_regprocedure('users.tutorial_class_lessons(uuid)') IS NULL,
  'old signatures without p_space_id are gone');

-- ---------------------------------------------------------------------------
-- Asset rules: buy_asset, upsert_savings_plan, execute_savings_plans
-- ---------------------------------------------------------------------------
INSERT INTO api.asset_prices (asset_id, tstamp, open, close) VALUES
  (1, CURRENT_DATE - 1, 0, 80), (2, CURRENT_DATE - 1, 0, 25)
ON CONFLICT (asset_id, tstamp) DO UPDATE SET close = EXCLUDED.close;
DELETE FROM api.asset_prices WHERE asset_id IN (1, 2) AND tstamp >= CURRENT_DATE;
SELECT api.rebuild_latest_prices();
-- A and C pass every tutorial path (the tutorial gate is tested elsewhere)
INSERT INTO users.lesson_progress (user_id, lesson_id, first_completed_at, last_completed_at, best_score, mastery)
SELECT u, l.id, now(), now(), 1, 1
FROM users.tutorial_lessons l,
     (VALUES ('dddddddd-0000-0000-0000-00000000000a'::uuid), ('dddddddd-0000-0000-0000-00000000000c'::uuid)) AS t(u);

SELECT pg_temp.check(pg_temp.err_as(:a, 'SELECT depots.buy_asset(2, ' || :'da' || ', 100)') = '42501 In deinem Space nicht handelbar'
                 AND pg_temp.err_as(:a, 'SELECT depots.buy_asset(1, ' || :'da' || ', 100)') IS NULL,
  'buy_asset: allowlist rejects unlisted assets (42501), allows listed');
SELECT pg_temp.check(pg_temp.err_as(:c, 'SELECT depots.buy_asset(1, ' || :'dc' || ', 100)') = '42501 In deinem Space nicht handelbar',
  'buy_asset: blocklist rejects listed assets');
SELECT pg_temp.check(pg_temp.err_as(:c, 'SELECT depots.buy_asset(2, ' || :'dc' || ', 100)') = '42501 In deinem Space nicht handelbar',
  'buy_asset: asset type switched off for the space is rejected');
UPDATE users.spaces SET allowed_asset_types = enum_range(NULL::AssetType) WHERE id = 990002;
SELECT pg_temp.check(pg_temp.err_as(:c, 'SELECT depots.buy_asset(2, ' || :'dc' || ', 100)') IS NULL,
  'buy_asset: ... and allowed once the type is switched back on');

SELECT pg_temp.check(pg_temp.err_as(:a, 'SELECT depots.upsert_savings_plan(' || :'da' || ', 2, 10, ''monthly'')') = '42501 In deinem Space nicht handelbar'
                 AND pg_temp.err_as(:c, 'SELECT depots.upsert_savings_plan(' || :'dc' || ', 1, 10, ''monthly'')') = '42501 In deinem Space nicht handelbar',
  'upsert_savings_plan: disallowed assets rejected (allowlist, blocklist)');
SELECT pg_temp.check(pg_temp.err_as(:a, 'SELECT depots.upsert_savings_plan(' || :'da' || ', 1, 10, ''monthly'')') IS NULL
                 AND pg_temp.err_as(:c, 'SELECT depots.upsert_savings_plan(' || :'dc' || ', 2, 10, ''monthly'')') IS NULL,
  'upsert_savings_plan: allowed assets work');
-- S1 drops asset 1 from its allowlist after A created the plan
DELETE FROM users.space_asset_list WHERE space_id = 990001 AND asset_id = 1;
SELECT depots.execute_savings_plans();
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM depots.transactions WHERE depot_id = :da AND type = 'savings_plan')
                 AND (SELECT last_executed IS NULL FROM depots.savings_plans WHERE depot_id = :da),
  'execute_savings_plans skips plans on assets the space no longer allows');
SELECT pg_temp.check(EXISTS (SELECT 1 FROM depots.transactions WHERE depot_id = :dc AND type = 'savings_plan' AND asset_id = 2),
  'execute_savings_plans still runs allowed plans');

\o
\echo 'spaces.sql: ALL PASS'
ROLLBACK;
