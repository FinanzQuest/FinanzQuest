-- =============================================================================
-- depots.scenarios_guard()
-- Depends on: depots.scenarios, depots.scenario_runs
-- -----------------------------------------------------------------------------
-- Trigger function (07-triggers/depots/scenarios_guard.sql). Once a scenario
-- left 'draft', its mechanics (asset, dates, speed, cash, exposure, reward
-- thresholds) are frozen because runs depend on them; title, summary,
-- description and reward amounts stay editable. Status may go
-- draft -> published, draft/published -> archived, and archived -> draft
-- (restore) as long as the scenario has no runs (runs and rewards depend on
-- the frozen mechanics; restoring clears published_at). Platform admins may
-- delete a scenario in any status (RLS: admins only); runs, trades and
-- rewards cascade. Error 55000.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.scenarios_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  IF OLD.status <> 'draft' AND (
       NEW.asset_id           IS DISTINCT FROM OLD.asset_id
    OR NEW.start_date         IS DISTINCT FROM OLD.start_date
    OR NEW.end_date           IS DISTINCT FROM OLD.end_date
    OR NEW.seconds_per_day    IS DISTINCT FROM OLD.seconds_per_day
    OR NEW.virtual_start_cash IS DISTINCT FROM OLD.virtual_start_cash
    OR NEW.start_exposure     IS DISTINCT FROM OLD.start_exposure
    OR NEW.min_return         IS DISTINCT FROM OLD.min_return
    OR NEW.min_bonus_score    IS DISTINCT FROM OLD.min_bonus_score
    OR NEW.published_at       IS DISTINCT FROM OLD.published_at
  ) THEN
    RAISE EXCEPTION 'scenario % is %: mechanics are frozen, only texts can be edited', OLD.id, OLD.status
      USING ERRCODE = '55000';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT ((OLD.status = 'draft' AND NEW.status IN ('published', 'archived'))
           OR (OLD.status = 'published' AND NEW.status = 'archived')
           OR (OLD.status = 'archived' AND NEW.status = 'draft')) THEN
    RAISE EXCEPTION 'scenario % cannot go from % to %', OLD.id, OLD.status, NEW.status
      USING ERRCODE = '55000';
  END IF;

  -- restore from the archive: only while nobody has played it
  IF OLD.status = 'archived' AND NEW.status = 'draft' THEN
    IF EXISTS (SELECT 1 FROM depots.scenario_runs r WHERE r.scenario_id = OLD.id) THEN
      RAISE EXCEPTION 'scenario % has runs and cannot go back to draft', OLD.id
        USING ERRCODE = '55000';
    END IF;
    NEW.published_at := NULL;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
