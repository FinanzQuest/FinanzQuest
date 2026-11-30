-- =============================================================================
-- MIGRATION 2026-12-21: space trash and co-admins, scenario deletion,
-- admin role guard, depot rename by managers
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-21_space_trash_coadmins.sql
--
-- Needs 2026-12-20_scenarios.sql.
--   - spaces: users.unarchive_space (restore from the trash),
--     users.archive_space now owner only (owner or platform admin),
--     users.delete_space (permanent, archived spaces only, owner or platform
--     admin), co-admins users.add_space_admin / remove_space_admin /
--     transfer_space_owner, helper users.has_space_owner_rights (owner =
--     users.space_admins.is_owner). Space FKs already cascade (memberships,
--     admins, invites, asset list) or SET NULL (creation keys): unchanged;
--   - scenarios: deletable in any status by platform admins, archived ->
--     draft allowed while there are no runs (scenarios_guard);
--     scenario_runs.scenario_id, scenario_rewards.scenario_id / run_id now
--     ON DELETE CASCADE;
--   - users.special_roles_admin_guard trigger: no self-revoke of the admin
--     role, never the last admin;
--   - depots.rename_depot: space managers (depots.can_manage_depot) too.
-- Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

-- scenario FKs: cascade from scenarios and runs
ALTER TABLE depots.scenario_runs
  DROP CONSTRAINT IF EXISTS scenario_runs_scenario_id_fkey,
  ADD CONSTRAINT scenario_runs_scenario_id_fkey
    FOREIGN KEY (scenario_id) REFERENCES depots.scenarios (id) ON DELETE CASCADE;
ALTER TABLE depots.scenario_rewards
  DROP CONSTRAINT IF EXISTS scenario_rewards_scenario_id_fkey,
  ADD CONSTRAINT scenario_rewards_scenario_id_fkey
    FOREIGN KEY (scenario_id) REFERENCES depots.scenarios (id) ON DELETE CASCADE,
  DROP CONSTRAINT IF EXISTS scenario_rewards_run_id_fkey,
  ADD CONSTRAINT scenario_rewards_run_id_fkey
    FOREIGN KEY (run_id) REFERENCES depots.scenario_runs (id) ON DELETE CASCADE;

\ir ../04-functions/depots/scenarios_guard.sql
\ir ../04-functions/depots/rename_depot.sql

\ir ../04-functions/users/has_space_owner_rights.sql
\ir ../04-functions/users/special_roles_admin_guard.sql
\ir ../04-functions/users/archive_space.sql
\ir ../04-functions/users/unarchive_space.sql
\ir ../04-functions/users/delete_space.sql
\ir ../04-functions/users/add_space_admin.sql
\ir ../04-functions/users/remove_space_admin.sql
\ir ../04-functions/users/transfer_space_owner.sql

\ir ../07-triggers/users/special_roles_admin_guard.sql

\ir ../10-grants/users/special_roles_admin_guard.sql
\ir ../10-grants/users/has_space_owner_rights.sql
\ir ../10-grants/users/unarchive_space.sql
\ir ../10-grants/users/delete_space.sql
\ir ../10-grants/users/add_space_admin.sql
\ir ../10-grants/users/remove_space_admin.sql
\ir ../10-grants/users/transfer_space_owner.sql

COMMIT;
