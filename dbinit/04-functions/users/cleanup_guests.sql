-- =============================================================================
-- PROCEDURE users.cleanup_guests(job_id, config)
-- Depends on: auth.users, auth.sessions, auth.refresh_tokens (GoTrue), depots.depots
-- -----------------------------------------------------------------------------
-- TimescaleDB job (12-jobs/cleanup_guests.sql). Deletes stale guests: anonymous
-- users whose last activity (newest session / refresh token update, else last sign-in, else
-- creation; a pending email_change_sent_at counts as activity) is older than config->>'days' days (default 30), together with
-- their depots. depots.depots.users is a uuid[] without FK; the trigger
-- users.on_auth_user_deleted (auth.users) deletes depots whose members are all
-- gone and removes the id from shared depots. Everything keyed on
-- auth.users (special_roles, lesson_*, learner_stats, GoTrue sessions and
-- identities) cascades from the user row.
-- =============================================================================

CREATE OR REPLACE PROCEDURE users.cleanup_guests(job_id int, config jsonb)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_days  int := COALESCE((config->>'days')::int, 30);
  v_stale uuid[];
BEGIN
  SELECT COALESCE(array_agg(u.id), '{}') INTO v_stale
  FROM auth.users u
  WHERE u.is_anonymous
    AND COALESCE(
          GREATEST(
            (SELECT max(s.updated_at) FROM auth.sessions s WHERE s.user_id = u.id),
            (SELECT max(r.updated_at) FROM auth.refresh_tokens r WHERE r.user_id = u.id::text),
            -- a pending e-mail change (guest upgrade awaiting confirmation) is activity
            u.email_change_sent_at
          ),
          u.last_sign_in_at,
          u.created_at
        ) < now() - make_interval(days => v_days);

  IF cardinality(v_stale) = 0 THEN
    RETURN;
  END IF;

  -- depots / transactions are cleaned up by the trigger users.on_auth_user_deleted
  DELETE FROM auth.users u WHERE u.id = ANY(v_stale);
END;
$$;
