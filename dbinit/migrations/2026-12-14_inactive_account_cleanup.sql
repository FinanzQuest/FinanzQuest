-- =============================================================================
-- MIGRATION 2026-12-14: delete inactive accounts after 2 years
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-14_inactive_account_cleanup.sql
--
-- Adds users.inactivity_warnings, users.last_activity, the updater RPCs
-- users.pending_inactivity_warnings / users.mark_inactivity_warned
-- (service_worker only) and users.cleanup_inactive plus a daily job (03:45):
-- regular accounts inactive for 2 years are deleted 30 days after their
-- warning mail (or at once if the e-mail was never confirmed). Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

GRANT USAGE ON SCHEMA users TO service_worker;

\ir ../03-tables/users/inactivity_warnings.sql
\ir ../09-policies/users/inactivity_warnings.sql
\ir ../10-grants/users/inactivity_warnings.sql

\ir ../04-functions/users/last_activity.sql
\ir ../10-grants/users/last_activity.sql
\ir ../04-functions/users/pending_inactivity_warnings.sql
\ir ../10-grants/users/pending_inactivity_warnings.sql
\ir ../04-functions/users/mark_inactivity_warned.sql
\ir ../10-grants/users/mark_inactivity_warned.sql
\ir ../04-functions/users/cleanup_inactive.sql
\ir ../10-grants/users/cleanup_inactive.sql

-- same as 12-jobs/cleanup_inactive.sql, guarded: add_job is not idempotent
SELECT add_job(
  proc              => 'users.cleanup_inactive',
  schedule_interval => INTERVAL '1 day',
  config            => '{"years": 2, "notice_days": 30}'::jsonb,
  initial_start     => date_trunc('day', NOW()) + INTERVAL '1 day 3 hours 45 minutes',
  scheduled         => true,
  fixed_schedule    => true
)
WHERE NOT EXISTS (
  SELECT 1 FROM timescaledb_information.jobs
  WHERE proc_schema = 'users' AND proc_name = 'cleanup_inactive'
);

COMMIT;
