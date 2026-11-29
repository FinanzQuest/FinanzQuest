-- =============================================================================
-- Job: users.cleanup_inactive — TimescaleDB background worker (daily 03:45)
-- Depends on: users.cleanup_inactive procedure
--             (04-functions/users/cleanup_inactive.sql)
-- Deletes regular accounts inactive for config.years years that were warned
-- config.notice_days days ago (or never confirmed their e-mail).
-- =============================================================================

SELECT add_job(
  proc              => 'users.cleanup_inactive',
  schedule_interval => INTERVAL '1 day',
  config            => '{"years": 2, "notice_days": 30}'::jsonb,
  initial_start     => date_trunc('day', NOW()) + INTERVAL '1 day 3 hours 45 minutes',
  scheduled         => true,
  fixed_schedule    => true
);
