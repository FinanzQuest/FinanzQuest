-- =============================================================================
-- depots.scenario_rules_guard()
-- Depends on: depots.scenarios, depots.scenario_rules
-- -----------------------------------------------------------------------------
-- Trigger function: rules of a non-draft scenario can neither be added nor
-- removed nor changed in their mechanics (kind, window, values, weight);
-- feedback_ok / feedback_fail stay editable. Moving a rule into a non-draft
-- scenario (UPDATE of scenario_id) is blocked too. Error 55000.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.scenario_rules_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_status text;
  v_target text;
BEGIN
  SELECT status INTO v_status FROM depots.scenarios
  WHERE id = CASE WHEN TG_OP = 'INSERT' THEN NEW.scenario_id ELSE OLD.scenario_id END;

  -- moving a rule into another scenario: the target must be a draft as well
  IF TG_OP = 'UPDATE' AND NEW.scenario_id <> OLD.scenario_id THEN
    SELECT s.status INTO v_target FROM depots.scenarios s WHERE s.id = NEW.scenario_id;
    IF v_target IS NOT NULL AND v_target <> 'draft' THEN
      RAISE EXCEPTION 'scenario is %: rules are frozen, rules cannot be moved into it', v_target
        USING ERRCODE = '55000';
    END IF;
  END IF;

  -- parent already gone (cascade from a draft delete) or still a draft: fine
  IF v_status IS NULL OR v_status = 'draft' THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  IF TG_OP = 'UPDATE'
     AND NEW.scenario_id = OLD.scenario_id
     AND NEW.kind        = OLD.kind
     AND NEW.from_date   = OLD.from_date
     AND NEW.to_date     = OLD.to_date
     AND NEW.min_value   IS NOT DISTINCT FROM OLD.min_value
     AND NEW.max_value   IS NOT DISTINCT FROM OLD.max_value
     AND NEW.weight      = OLD.weight THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'scenario is %: rules are frozen, only feedback texts can be edited', v_status
    USING ERRCODE = '55000';
END;
$$;
