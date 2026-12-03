-- =============================================================================
-- depots.save_scenario(p_scenario, p_rules, p_events)
-- Depends on: depots.scenarios, scenario_rules, scenario_events, users.has_role
-- -----------------------------------------------------------------------------
-- Admin RPC used by the scenario editor: saves a scenario and replaces its
-- rules and events in ONE transaction. Returns the scenario id.
--   p_scenario  jsonb object; "id" present = update, absent = new draft.
--               Keys: title, summary, description_md, asset_id, start_date,
--               end_date, seconds_per_day, virtual_start_cash, start_exposure,
--               min_return, min_bonus_score, reward_virtual_cash,
--               bonus_virtual_cash, translations.
--   p_rules     jsonb array (kind, from_date, to_date, min_value, max_value,
--               weight, feedback_ok, feedback_fail, translations; "id" for
--               existing rules).
--   p_events    jsonb array (event_date, title, body, source_url, kind,
--               translations; kind defaults to 'news').
-- translations ({"en": {...}}, see the table files) is optional everywhere:
-- an absent or null key keeps the stored value (rules matched by "id", events
-- by "id" or else by event_date + title), so callers that do not know the
-- field yet do not wipe it. A malformed value fails the CHECK (23514).
-- Draft: everything is written, rules replaced. Published/archived: only
-- title, summary, description_md, translations and the reward amounts of the
-- scenario and the feedback texts (+ translations) of existing rules (the
-- guard triggers enforce this too).
-- Errors: 42501 not an admin, 22023 unknown scenario / bad input.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.save_scenario(
  p_scenario jsonb,
  p_rules    jsonb,
  p_events   jsonb
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id        bigint;
  v_status    text;
  r           jsonb;
  v_old_rules jsonb;
  v_old_evts  jsonb;
BEGIN
  IF NOT users.has_role('admin') THEN
    RAISE EXCEPTION 'admin only' USING ERRCODE = '42501';
  END IF;
  IF p_scenario IS NULL OR jsonb_typeof(p_scenario) <> 'object' THEN
    RAISE EXCEPTION 'p_scenario must be an object' USING ERRCODE = '22023';
  END IF;
  p_rules  := COALESCE(p_rules,  '[]'::jsonb);
  p_events := COALESCE(p_events, '[]'::jsonb);
  IF jsonb_typeof(p_rules) <> 'array' OR jsonb_typeof(p_events) <> 'array' THEN
    RAISE EXCEPTION 'p_rules and p_events must be arrays' USING ERRCODE = '22023';
  END IF;

  v_id := NULLIF(p_scenario ->> 'id', '')::bigint;

  IF v_id IS NULL THEN
    INSERT INTO depots.scenarios (
      title, summary, description_md, asset_id, start_date, end_date,
      seconds_per_day, virtual_start_cash, start_exposure, min_return,
      min_bonus_score, reward_virtual_cash, bonus_virtual_cash, translations)
    VALUES (
      p_scenario ->> 'title',
      COALESCE(p_scenario ->> 'summary', ''),
      COALESCE(p_scenario ->> 'description_md', ''),
      (p_scenario ->> 'asset_id')::bigint,
      (p_scenario ->> 'start_date')::date,
      (p_scenario ->> 'end_date')::date,
      COALESCE((p_scenario ->> 'seconds_per_day')::numeric, 1),
      COALESCE((p_scenario ->> 'virtual_start_cash')::numeric, 10000),
      COALESCE((p_scenario ->> 'start_exposure')::numeric, 0),
      COALESCE((p_scenario ->> 'min_return')::numeric, 0),
      COALESCE((p_scenario ->> 'min_bonus_score')::numeric, 0.8),
      COALESCE((p_scenario ->> 'reward_virtual_cash')::numeric, 0),
      COALESCE((p_scenario ->> 'bonus_virtual_cash')::numeric, 0),
      COALESCE(NULLIF(p_scenario -> 'translations', 'null'::jsonb), '{}'::jsonb))
    RETURNING id INTO v_id;
    v_status := 'draft';
  ELSE
    SELECT status INTO v_status FROM depots.scenarios WHERE id = v_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'unknown scenario %', v_id USING ERRCODE = '22023';
    END IF;
    IF v_status = 'draft' THEN
      UPDATE depots.scenarios SET
        title               = p_scenario ->> 'title',
        summary             = COALESCE(p_scenario ->> 'summary', ''),
        description_md      = COALESCE(p_scenario ->> 'description_md', ''),
        asset_id            = (p_scenario ->> 'asset_id')::bigint,
        start_date          = (p_scenario ->> 'start_date')::date,
        end_date            = (p_scenario ->> 'end_date')::date,
        seconds_per_day     = (p_scenario ->> 'seconds_per_day')::numeric,
        virtual_start_cash  = (p_scenario ->> 'virtual_start_cash')::numeric,
        start_exposure      = (p_scenario ->> 'start_exposure')::numeric,
        min_return          = (p_scenario ->> 'min_return')::numeric,
        min_bonus_score     = (p_scenario ->> 'min_bonus_score')::numeric,
        reward_virtual_cash = (p_scenario ->> 'reward_virtual_cash')::numeric,
        bonus_virtual_cash  = (p_scenario ->> 'bonus_virtual_cash')::numeric,
        translations        = COALESCE(NULLIF(p_scenario -> 'translations', 'null'::jsonb), translations)
      WHERE id = v_id;
    ELSE
      UPDATE depots.scenarios SET
        title               = p_scenario ->> 'title',
        summary             = COALESCE(p_scenario ->> 'summary', ''),
        description_md      = COALESCE(p_scenario ->> 'description_md', ''),
        reward_virtual_cash = (p_scenario ->> 'reward_virtual_cash')::numeric,
        bonus_virtual_cash  = (p_scenario ->> 'bonus_virtual_cash')::numeric,
        translations        = COALESCE(NULLIF(p_scenario -> 'translations', 'null'::jsonb), translations)
      WHERE id = v_id;
    END IF;
  END IF;

  -- stored translations, kept for rows whose input carries none
  SELECT COALESCE(jsonb_object_agg(ru.id::text, ru.translations), '{}'::jsonb)
  INTO v_old_rules
  FROM depots.scenario_rules ru WHERE ru.scenario_id = v_id;
  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', e.id, 'event_date', e.event_date,
                                               'title', e.title, 'translations', e.translations)),
                  '[]'::jsonb)
  INTO v_old_evts
  FROM depots.scenario_events e WHERE e.scenario_id = v_id;

  IF v_status = 'draft' THEN
    DELETE FROM depots.scenario_rules WHERE scenario_id = v_id;
    INSERT INTO depots.scenario_rules (
      scenario_id, kind, from_date, to_date, min_value, max_value, weight,
      feedback_ok, feedback_fail, translations)
    SELECT v_id, x ->> 'kind', (x ->> 'from_date')::date, (x ->> 'to_date')::date,
           (x ->> 'min_value')::numeric, (x ->> 'max_value')::numeric,
           COALESCE((x ->> 'weight')::numeric, 1),
           COALESCE(x ->> 'feedback_ok', ''), COALESCE(x ->> 'feedback_fail', ''),
           COALESCE(NULLIF(x -> 'translations', 'null'::jsonb), v_old_rules -> (x ->> 'id'), '{}'::jsonb)
    FROM jsonb_array_elements(p_rules) x;
  ELSE
    FOR r IN SELECT * FROM jsonb_array_elements(p_rules) LOOP
      IF r ->> 'id' IS NOT NULL THEN
        UPDATE depots.scenario_rules SET
          feedback_ok   = COALESCE(r ->> 'feedback_ok', ''),
          feedback_fail = COALESCE(r ->> 'feedback_fail', ''),
          translations  = COALESCE(NULLIF(r -> 'translations', 'null'::jsonb), translations)
        WHERE id = (r ->> 'id')::bigint AND scenario_id = v_id;
      END IF;
    END LOOP;
  END IF;

  DELETE FROM depots.scenario_events WHERE scenario_id = v_id;
  INSERT INTO depots.scenario_events (scenario_id, event_date, title, body, source_url, kind, translations)
  SELECT v_id, (x ->> 'event_date')::date, x ->> 'title',
         COALESCE(x ->> 'body', ''), NULLIF(x ->> 'source_url', ''),
         COALESCE(NULLIF(x ->> 'kind', ''), 'news'),
         COALESCE(NULLIF(x -> 'translations', 'null'::jsonb),
                  (SELECT o -> 'translations' FROM jsonb_array_elements(v_old_evts) o
                   WHERE o ->> 'id' = x ->> 'id'
                      OR (x ->> 'id' IS NULL
                          AND o ->> 'event_date' = (x ->> 'event_date')::date::text
                          AND o ->> 'title' = x ->> 'title')
                   ORDER BY (o ->> 'id' = x ->> 'id') DESC NULLS LAST LIMIT 1),
                  '{}'::jsonb)
  FROM jsonb_array_elements(p_events) x;

  RETURN v_id;
END;
$$;
