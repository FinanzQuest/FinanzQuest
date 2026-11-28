-- =============================================================================
-- FUNCTION users.pending_inactivity_warnings()
-- Depends on: users.last_activity, users.inactivity_warnings, users.special_roles
-- -----------------------------------------------------------------------------
-- Called by the updater (service_worker) to find accounts that need the
-- "inactive, will be deleted" mail: regular (non-guest, non-admin) users with a
-- confirmed address whose activity is older than 2 years minus the 30-day
-- notice, and who were not warned since their last activity (a login after the
-- warning makes them eligible again). delete_after is the earliest deletion
-- date users.cleanup_inactive honours: the activity + 2 years, but never
-- sooner than 30 days from now.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.pending_inactivity_warnings()
RETURNS TABLE (user_id uuid, email text, name text, delete_after timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT a.id, a.email::text, a.name,
         GREATEST(a.activity + interval '2 years', now() + interval '30 days')
  FROM (
    SELECT u.id, u.email, u.raw_user_meta_data ->> 'name' AS name,
           users.last_activity(u.id) AS activity
    FROM auth.users u
    WHERE NOT u.is_anonymous
      AND u.email_confirmed_at IS NOT NULL
      AND u.email IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM users.special_roles r
                      WHERE r.user_id = u.id AND r.user_role = 'admin')
  ) a
  WHERE a.activity < now() - interval '2 years' + interval '30 days'
    AND NOT EXISTS (SELECT 1 FROM users.inactivity_warnings w
                    WHERE w.user_id = a.id AND w.warned_at >= a.activity);
$$;
