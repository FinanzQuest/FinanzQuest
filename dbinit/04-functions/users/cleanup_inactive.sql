-- =============================================================================
-- PROCEDURE users.cleanup_inactive(job_id, config)
-- Depends on: users.last_activity, users.inactivity_warnings, users.special_roles,
--             trigger users.on_auth_user_deleted (depots)
-- -----------------------------------------------------------------------------
-- TimescaleDB job (12-jobs/cleanup_inactive.sql). Deletes regular accounts
-- (not anonymous, not admin) inactive for config->>'years' years (default 2)
-- that either were warned after their last activity at least
-- config->>'notice_days' days ago (default 30), or never confirmed their
-- e-mail (nothing to warn, nothing to lose). Guests: users.cleanup_guests.
-- Depots etc. are cleaned up by users.on_auth_user_deleted / cascades.
-- =============================================================================

CREATE OR REPLACE PROCEDURE users.cleanup_inactive(job_id int, config jsonb)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_years  int := COALESCE((config->>'years')::int, 2);
  v_notice int := COALESCE((config->>'notice_days')::int, 30);
BEGIN
  DELETE FROM auth.users u
  WHERE NOT u.is_anonymous
    AND NOT EXISTS (SELECT 1 FROM users.special_roles r
                    WHERE r.user_id = u.id AND r.user_role = 'admin')
    AND users.last_activity(u.id) < now() - make_interval(years => v_years)
    AND (
      u.email_confirmed_at IS NULL
      OR EXISTS (
        SELECT 1 FROM users.inactivity_warnings w
        WHERE w.user_id = u.id
          AND w.warned_at >= users.last_activity(u.id)
          AND w.warned_at < now() - make_interval(days => v_notice)
      )
    );
END;
$$;
