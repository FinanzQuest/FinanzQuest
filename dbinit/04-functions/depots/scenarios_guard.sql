-- =============================================================================
-- depots.scenarios_guard()
-- Depends on: depots.scenarios
-- -----------------------------------------------------------------------------
-- Trigger function (07-triggers/depots/scenarios_guard.sql). Once a scenario
-- left 'draft', its mechanics (asset, dates, speed, cash, exposure, reward
-- thresholds) are frozen because runs depend on them; title, summary,
-- description and reward amounts stay editable. Status may only go
-- draft -> published -> archived (or draft -> archived); non-drafts cannot be
-- deleted. Error 55000.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.scenarios_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status <> 'draft' THEN
      RAISE EXCEPTION 'scenario % is % and cannot be deleted (archive it instead)', OLD.id, OLD.status
        USING ERRCODE = '55000';
    END IF;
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
           OR (OLD.status = 'published' AND NEW.status = 'archived')) THEN
    RAISE EXCEPTION 'scenario % cannot go from % to %', OLD.id, OLD.status, NEW.status
      USING ERRCODE = '55000';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
