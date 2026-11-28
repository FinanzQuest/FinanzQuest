-- =============================================================================
-- FUNCTION users.mark_inactivity_warned(p_user_id uuid)
-- Depends on: users.inactivity_warnings
-- -----------------------------------------------------------------------------
-- Called by the updater (service_worker) after the warning mail went out.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.mark_inactivity_warned(p_user_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO users.inactivity_warnings (user_id, warned_at)
  VALUES (p_user_id, now())
  ON CONFLICT (user_id) DO UPDATE SET warned_at = EXCLUDED.warned_at;
$$;
