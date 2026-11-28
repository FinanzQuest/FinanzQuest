-- =============================================================================
-- MIGRATION 2026-12-16: spaces (scoping)
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-16_spaces_scoping.sql
--
-- Scopes existing objects to spaces (needs 2026-12-15_spaces_core.sql):
--   - depots.depots readable via depots.is_depot_visible; teacher policies on
--     depots / transactions / holdings / savings_plans / savings_plans_budget
--     replaced by depots.can_manage_depot; special_roles managers' policy via
--     users.can_view_learner
--   - users.can_manage_space, depots.can_manage_depot / is_depot_visible and
--     users.can_view_learner rewritten as single queries (per-row RLS cost)
--   - depots.leaderboard: only the reader's space (users.current_space_id,
--     now EXECUTE for anon too: functions in views run with reader rights)
--   - users.get_all_profiles / can_view_learner: own and managed spaces
--   - buy_asset / upsert_savings_plan reject assets the depot's space does not
--     allow (42501); execute_savings_plans skips them
--   - grant_reward, get_depot_overview, get_admin_overview, new_depot_for_user:
--     space managers (users.can_manage_space) instead of teachers;
--     grant_teacher / revoke_teacher: platform admins only (legacy)
--   - users.stats / tutorial_class_overview / tutorial_class_lessons take
--     p_space_id (old signatures dropped); new users.space_members_overview
-- No has_role('teacher') check remains (the enum value stays). Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

-- functions -------------------------------------------------------------------
-- the RLS helpers, flattened into single queries (same rules; they run per row)
\ir ../04-functions/users/can_manage_space.sql
\ir ../04-functions/depots/can_manage_depot.sql
\ir ../04-functions/depots/is_depot_visible.sql
\ir ../04-functions/users/can_view_learner.sql
\ir ../04-functions/users/get_all_profiles.sql
\ir ../04-functions/users/get_admin_overview.sql
\ir ../04-functions/users/grant_teacher.sql
\ir ../04-functions/users/revoke_teacher.sql
\ir ../04-functions/depots/buy_asset.sql
\ir ../04-functions/depots/upsert_savings_plan.sql
\ir ../04-functions/depots/execute_savings_plans.sql
\ir ../04-functions/depots/new_depot_for_user.sql
\ir ../04-functions/depots/grant_reward.sql
\ir ../04-functions/depots/get_depot_overview.sql

-- new signatures (p_space_id); the old ones are dropped
DROP FUNCTION IF EXISTS users."stats"();
DROP FUNCTION IF EXISTS users.tutorial_class_overview();
DROP FUNCTION IF EXISTS users.tutorial_class_lessons(uuid);
\ir ../04-functions/users/stats.sql
\ir ../04-functions/users/tutorial_class_overview.sql
\ir ../04-functions/users/tutorial_class_lessons.sql
\ir ../04-functions/users/space_members_overview.sql

-- views -----------------------------------------------------------------------
\ir ../06-views/depots/leaderboard.sql

-- policies (old and new names dropped, then the files re-applied) -------------
DROP POLICY IF EXISTS "Anyone can read depots" ON depots.depots;
DROP POLICY IF EXISTS "Visible depots can be read" ON depots.depots;
DROP POLICY IF EXISTS "auth_admin_insert" ON depots.depots;
DROP POLICY IF EXISTS "Teachers can delete Depots" ON depots.depots;
DROP POLICY IF EXISTS "Space managers can delete depots" ON depots.depots;
\ir ../09-policies/depots/depots.sql

DROP POLICY IF EXISTS "Users can read their depot transactions" ON depots.transactions;
DROP POLICY IF EXISTS "Teachers can view all transactions" ON depots.transactions;
DROP POLICY IF EXISTS "Space managers can view transactions" ON depots.transactions;
\ir ../09-policies/depots/transactions.sql

DROP POLICY IF EXISTS "Users can read their depot holdings" ON depots.holdings;
DROP POLICY IF EXISTS "Teachers can view all holdings" ON depots.holdings;
DROP POLICY IF EXISTS "Space managers can view holdings" ON depots.holdings;
\ir ../09-policies/depots/holdings.sql

DROP POLICY IF EXISTS "Users can read their depot savings plans" ON depots.savings_plans;
DROP POLICY IF EXISTS "Teachers can view all savings plans entrys" ON depots.savings_plans;
DROP POLICY IF EXISTS "Space managers can view savings plans" ON depots.savings_plans;
\ir ../09-policies/depots/savings_plans.sql

DROP POLICY IF EXISTS "Users can read their budget" ON depots.savings_plans_budget;
DROP POLICY IF EXISTS "Teachers can read all budgets" ON depots.savings_plans_budget;
DROP POLICY IF EXISTS "Teachers can grant budget" ON depots.savings_plans_budget;
DROP POLICY IF EXISTS "Teachers can update all budgets" ON depots.savings_plans_budget;
DROP POLICY IF EXISTS "Space managers can read budgets" ON depots.savings_plans_budget;
DROP POLICY IF EXISTS "Space managers can grant budget" ON depots.savings_plans_budget;
DROP POLICY IF EXISTS "Space managers can update budgets" ON depots.savings_plans_budget;
\ir ../09-policies/depots/savings_plans_budget.sql

DROP POLICY IF EXISTS "Users can view own role" ON users.special_roles;
DROP POLICY IF EXISTS "Admins can update roles" ON users.special_roles;
DROP POLICY IF EXISTS "Admins can insert roles" ON users.special_roles;
DROP POLICY IF EXISTS "Admins can delete roles" ON users.special_roles;
DROP POLICY IF EXISTS "Teachers can view special roles" ON users.special_roles;
DROP POLICY IF EXISTS "Space managers can view special roles" ON users.special_roles;
\ir ../09-policies/users/special_roles.sql

-- grants ----------------------------------------------------------------------
-- anon reads depots.leaderboard, which calls current_space_id
\ir ../10-grants/users/current_space_id.sql
\ir ../10-grants/users/stats.sql
\ir ../10-grants/users/tutorial_class_overview.sql
\ir ../10-grants/users/tutorial_class_lessons.sql
\ir ../10-grants/users/space_members_overview.sql

COMMIT;
