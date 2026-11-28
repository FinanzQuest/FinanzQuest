-- =============================================================================
-- depots.scenario_run_counts()
-- Depends on: depots.scenario_runs, users.has_role
-- -----------------------------------------------------------------------------
-- Admin-only: number of runs per scenario (all users), grouped in the DB so the
-- editor list does not fetch every run row. Scenarios without runs are absent.
-- Error 42501 for non-admins.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.scenario_run_counts()
RETURNS TABLE (scenario_id bigint, runs bigint)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT users.has_role('admin') THEN
    RAISE EXCEPTION 'admin only' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT r.scenario_id, count(*)
    FROM depots.scenario_runs r
    GROUP BY r.scenario_id;
END;
$$;
