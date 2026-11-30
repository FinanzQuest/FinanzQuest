-- =============================================================================
-- seed/scenarios.sql — default scenarios ("Szenarien") with rules and events
-- Depends on: api.assets (seed/assets.sql), depots.scenarios / scenario_rules /
--             scenario_events / scenario_days
-- -----------------------------------------------------------------------------
-- Idempotent and keyed on the scenario title: an existing scenario is never
-- changed (admins may have edited it). Assets are looked up by symbol.
-- A scenario is only PUBLISHED when api.asset_prices covers its window
-- (>= 20 rows, first/last close within 10 days of start/end). Otherwise it
-- stays a draft and a NOTICE says why; a later run (after the updater or a
-- backfill delivered prices) publishes drafts of this seed. A missing asset
-- is skipped with a NOTICE. Prices before 2020 need the updater backfill
-- (docs/scenarios.md, "History before 2020"): Finanzkrise (IVV) and
-- Dotcom (AMZN) stay drafts until then.
-- publish_scenario() is admin-only (users.has_role) and cannot run in a seed;
-- the snapshot below repeats its logic (same query, same checks).
-- Facts in the event texts are historical; no figures beyond well-known ones.
-- Virtual money only.
-- =============================================================================

CREATE OR REPLACE FUNCTION pg_temp.seed_scenario(
  p_title text, p_symbol text, p_summary text, p_description text,
  p_start date, p_end date, p_seconds_per_day numeric, p_cash numeric,
  p_exposure numeric, p_min_return numeric, p_reward numeric, p_bonus numeric,
  p_rules jsonb, p_events jsonb
) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_asset bigint;
  v_id    bigint;
  v_status text;
  v_n     integer;
  v_first date;
  v_last  date;
BEGIN
  SELECT status, id INTO v_status, v_id FROM depots.scenarios WHERE title = p_title;

  IF NOT FOUND THEN
    SELECT id INTO v_asset FROM api.assets WHERE symbol = p_symbol;
    IF v_asset IS NULL THEN
      RAISE NOTICE 'seed scenario "%": asset % not found, skipped', p_title, p_symbol;
      RETURN;
    END IF;

    INSERT INTO depots.scenarios (title, summary, description_md, asset_id, start_date, end_date,
      seconds_per_day, virtual_start_cash, start_exposure, min_return,
      reward_virtual_cash, bonus_virtual_cash)
    VALUES (p_title, p_summary, p_description, v_asset, p_start, p_end,
      p_seconds_per_day, p_cash, p_exposure, p_min_return, p_reward, p_bonus)
    RETURNING id INTO v_id;

    INSERT INTO depots.scenario_rules (scenario_id, kind, from_date, to_date, min_value, max_value,
      weight, feedback_ok, feedback_fail)
    SELECT v_id, r->>'kind', (r->>'from')::date, (r->>'to')::date,
           (r->>'min')::numeric, (r->>'max')::numeric, COALESCE((r->>'weight')::numeric, 1),
           r->>'ok', r->>'fail'
    FROM jsonb_array_elements(p_rules) r;

    INSERT INTO depots.scenario_events (scenario_id, event_date, title, body)
    SELECT v_id, (e->>'date')::date, e->>'title', e->>'body'
    FROM jsonb_array_elements(p_events) e;

    v_status := 'draft';
  END IF;

  IF v_status <> 'draft' THEN
    RETURN;
  END IF;

  SELECT s.asset_id INTO v_asset FROM depots.scenarios s WHERE s.id = v_id;
  SELECT count(*), min(tstamp), max(tstamp) INTO v_n, v_first, v_last
  FROM api.asset_prices
  WHERE asset_id = v_asset AND tstamp BETWEEN p_start AND p_end AND close IS NOT NULL AND close > 0;

  IF v_n < 20 OR v_first > p_start + 10 OR v_last < p_end - 10 THEN
    RAISE NOTICE 'seed scenario "%": no price coverage % .. % for % (% rows), stays draft',
      p_title, p_start, p_end, p_symbol, v_n;
    RETURN;
  END IF;

  DELETE FROM depots.scenario_days WHERE scenario_id = v_id;
  INSERT INTO depots.scenario_days (scenario_id, day_index, tstamp, close)
  SELECT v_id, (row_number() OVER (ORDER BY tstamp) - 1)::integer, tstamp, close::numeric
  FROM api.asset_prices
  WHERE asset_id = v_asset AND tstamp BETWEEN p_start AND p_end AND close IS NOT NULL AND close > 0;

  UPDATE depots.scenarios SET status = 'published', published_at = now() WHERE id = v_id;
  RAISE NOTICE 'seed scenario "%": published with % days', p_title, v_n;
END;
$$;

-- 1. Finanzkrise 2008 (needs backfill; draft until prices exist)
SELECT pg_temp.seed_scenario(
  'Finanzkrise 2008', 'IVV',
  'Lehman-Pleite, Bankenrettung und Börsentief: Wie verhältst du dich im größten Crash seit 1929?',
  $d$## Ausgangslage
Juni 2008: Die Immobilienblase in den USA platzt, Banken geraten ins Wanken. Du verwaltest 10.000 € virtuelles Geld und hältst einen S&P-500-ETF (iShares IVV) sowie eine Cash-Reserve.

## Deine Aufgabe
Die Kurse werden in den kommenden Monaten stark fallen und sich später wieder erholen. Triff deine Entscheidungen ruhig und nach Plan.

## Lernziel
Wer in der Panik alles verkauft, realisiert den Verlust und verpasst die Erholung. Ein Mindestanteil an Aktien und das Nachkaufen in der Krise (Rebalancing) sind Teil einer langfristigen Strategie.

Nur virtuelles Geld, keine Anlageberatung.$d$,
  DATE '2008-06-02', DATE '2009-06-30', 0.5, 10000, 0.6, -0.35, 200, 300,
  $j$[
    {"kind":"no_sell","from":"2008-09-15","to":"2008-10-31","weight":2,
     "ok":"Du hast in den Wochen nach der Lehman-Pleite nicht verkauft. Panikverkäufe machen Buchverluste zu echten Verlusten.",
     "fail":"Du hast in der akuten Panikphase nach der Lehman-Pleite verkauft. Dadurch hast du Verluste festgeschrieben und die spätere Erholung nur teilweise mitgenommen."},
    {"kind":"exposure_band","from":"2008-06-02","to":"2009-06-30","min":0.4,"max":1,"weight":1,
     "ok":"Dein Aktienanteil blieb im Korridor von 40 bis 100 %. Du warst durchgehend investiert.",
     "fail":"Dein Aktienanteil fiel zeitweise unter 40 %. Wer zu stark aus dem Markt geht, verpasst die Erholung."},
    {"kind":"net_buy","from":"2009-03-01","to":"2009-06-30","min":0.1,"weight":1,
     "ok":"Du hast im Frühjahr 2009 nachgekauft, als die Kurse niedrig waren.",
     "fail":"Du hast im Frühjahr 2009 kaum nachgekauft. Gerade nach starken Kursverlusten können Zukäufe langfristig helfen."}
  ]$j$::jsonb,
  $j$[
    {"date":"2008-09-07","title":"US-Regierung stellt Fannie Mae und Freddie Mac unter Aufsicht","body":"Die beiden großen Hypothekenfinanzierer werden unter staatliche Zwangsverwaltung gestellt. Die Sorge vor einer Ausweitung der Immobilienkrise wächst."},
    {"date":"2008-09-15","title":"Lehman Brothers meldet Insolvenz an","body":"Die US-Investmentbank ist pleite, ein Rettungsversuch der Regierung bleibt aus. Die Märkte reagieren mit starken Kursverlusten."},
    {"date":"2008-09-16","title":"US-Notenbank stützt Versicherer AIG","body":"Die Fed stellt AIG einen Notkredit bereit, um eine weitere Kettenreaktion im Finanzsystem zu verhindern."},
    {"date":"2008-09-29","title":"US-Repräsentantenhaus lehnt Rettungspaket ab","body":"Das geplante Bankenrettungspaket scheitert zunächst im Kongress. Die US-Börsen erleben einen der größten Tagesverluste ihrer Geschichte."},
    {"date":"2008-10-03","title":"US-Rettungsprogramm TARP tritt in Kraft","body":"Nach einer zweiten Abstimmung unterzeichnet der Präsident das Rettungspaket für den Finanzsektor."},
    {"date":"2008-10-08","title":"Notenbanken senken weltweit gemeinsam die Zinsen","body":"Fed, EZB und weitere Zentralbanken reagieren koordiniert auf die Krise und senken die Leitzinsen."},
    {"date":"2008-12-16","title":"Fed senkt Leitzins auf nahe null","body":"Die US-Notenbank setzt den Leitzins auf 0 bis 0,25 %. Weitere Maßnahmen zur Stützung der Wirtschaft folgen."},
    {"date":"2009-03-09","title":"Der S&P 500 erreicht sein Krisentief","body":"Der Index schließt bei 676,53 Punkten auf dem tiefsten Stand der Krise. Wer hier verkauft hat, verpasste die folgende Erholung."},
    {"date":"2009-03-18","title":"Fed kündigt Ankauf von Staatsanleihen an","body":"Die US-Notenbank will in großem Umfang Anleihen kaufen, um die Zinsen zu drücken und die Wirtschaft zu stützen."},
    {"date":"2009-05-07","title":"Ergebnisse der Bankenstresstests veröffentlicht","body":"Die US-Aufsicht legt die Ergebnisse der Stresstests großer Banken vor. Das Vertrauen in den Finanzsektor kehrt langsam zurück."}
  ]$j$::jsonb);

-- 2. Corona-Crash 2020 (MSCI World ETF, EUR)
SELECT pg_temp.seed_scenario(
  'Corona-Crash 2020', 'EUNL.DE',
  'Der schnellste Börsencrash der Geschichte und die rasche Erholung: Behältst du die Nerven?',
  $d$## Ausgangslage
Januar 2020: Du hast 10.000 € virtuelles Geld und bist vollständig in einem Welt-ETF (iShares MSCI World) investiert. Aus China kommen erste Meldungen über ein neues Virus.

## Deine Aufgabe
In den nächsten Wochen werden die Kurse stark einbrechen. Entscheide, ob du hältst, verkaufst oder nachkaufst.

## Lernziel
Panikverkäufe im Tief sind einer der teuersten Fehler. Die Kurse erholten sich innerhalb weniger Monate. Breit gestreute ETFs belohnen Geduld.

Nur virtuelles Geld, keine Anlageberatung.$d$,
  DATE '2020-01-02', DATE '2020-09-30', 0.5, 10000, 1, -0.05, 200, 300,
  $j$[
    {"kind":"no_sell","from":"2020-02-20","to":"2020-04-30","weight":2,
     "ok":"Du hast während des Crashs nicht verkauft und die Erholung mitgenommen.",
     "fail":"Du hast im Crash verkauft. Dadurch wurden Buchverluste zu echten Verlusten und die schnelle Erholung nur teilweise mitgenommen."},
    {"kind":"exposure_band","from":"2020-02-20","to":"2020-09-30","min":0.8,"max":1,"weight":1,
     "ok":"Dein Aktienanteil blieb durchgehend hoch. Du warst bei der Erholung dabei.",
     "fail":"Dein Aktienanteil fiel zeitweise unter 80 %. Ein zu niedriger Anteil kostet in der Erholung Rendite."}
  ]$j$::jsonb,
  $j$[
    {"date":"2020-01-23","title":"China riegelt die Stadt Wuhan ab","body":"Wegen eines neuartigen Coronavirus werden Verkehrsverbindungen der Millionenstadt gekappt. Die Börsen reagieren zunächst verhalten."},
    {"date":"2020-03-11","title":"WHO erklärt Corona zur Pandemie","body":"Die Weltgesundheitsorganisation stuft die Ausbreitung des Virus offiziell als Pandemie ein. Die Börsen geben weiter nach."},
    {"date":"2020-03-15","title":"Fed senkt Leitzins auf nahe null","body":"Die US-Notenbank senkt den Leitzins auf 0 bis 0,25 % und kündigt Anleihekäufe an."},
    {"date":"2020-03-16","title":"Schwarzer Montag an den Börsen","body":"Die Aktienmärkte brechen weltweit massiv ein. Der Dow Jones erlebt seinen größten Tagesverlust seit 1987."},
    {"date":"2020-03-23","title":"Der Markt erreicht sein Tief","body":"Die US-Börsen schließen auf dem tiefsten Stand des Crashs. Die Fed kündigt unbegrenzte Anleihekäufe an."},
    {"date":"2020-03-27","title":"US-Hilfspaket über 2 Billionen Dollar beschlossen","body":"Der US-Präsident unterzeichnet das CARES-Gesetz mit Hilfen für Haushalte und Unternehmen."},
    {"date":"2020-08-18","title":"S&P 500 erreicht neues Rekordhoch","body":"Rund fünf Monate nach dem Crash übertrifft der US-Index sein Hoch vom Februar. Wer durchgehalten hat, wurde belohnt."}
  ]$j$::jsonb);

-- 3. Dotcom-Blase (needs backfill; draft until prices exist)
SELECT pg_temp.seed_scenario(
  'Dotcom-Blase 2000', 'AMZN',
  'Internet-Euphorie und Platzen der Blase: Was passiert mit einer einzelnen Aktie, wenn die Stimmung kippt?',
  $d$## Ausgangslage
Oktober 1999: Internetfirmen steigen an der Börse rasant, viele ohne Gewinne. Du hast 10.000 € virtuelles Geld und kaufst die Amazon-Aktie, die für die Dotcom-Zeit steht.

## Deine Aufgabe
Die Kurse am NASDAQ erreichen im März 2000 ihr Hoch und fallen danach lange. Steuere, wie viel deines Geldes in der einzelnen Aktie steckt.

## Lernziel
Einzelne Aktien können Jahre brauchen, um Verluste auszugleichen, oder gar nie. Breite Streuung und eine Begrenzung einzelner Positionen schützen vor Klumpenrisiken.

Nur virtuelles Geld, keine Anlageberatung.$d$,
  DATE '1999-10-01', DATE '2001-06-29', 0.4, 10000, 0.5, -0.3, 200, 300,
  $j$[
    {"kind":"exposure_band","from":"2000-03-10","to":"2001-06-29","min":0,"max":0.6,"weight":2,
     "ok":"Du hast den Anteil der Einzelaktie nach dem Hoch begrenzt und das Klumpenrisiko klein gehalten.",
     "fail":"Du hast zeitweise mehr als 60 % in der Einzelaktie gehalten. Eine große Position erhöht das Risiko bei einem Kursverfall stark."}
  ]$j$::jsonb,
  $j$[
    {"date":"2000-03-10","title":"Der NASDAQ Composite erreicht sein Rekordhoch","body":"Der Technologieindex schließt über 5.000 Punkten. Es ist das Hoch der Dotcom-Blase."},
    {"date":"2000-04-14","title":"NASDAQ verliert an einem Tag fast 10 %","body":"Der Technologieindex erlebt einen der größten Tagesverluste seiner Geschichte. Die Kursverluste von Internetwerten setzen sich fort."},
    {"date":"2000-05-16","title":"Fed erhöht den Leitzins auf 6,5 %","body":"Die US-Notenbank hebt den Leitzins zum sechsten Mal innerhalb eines Jahres an."},
    {"date":"2001-01-03","title":"Überraschende Zinssenkung der Fed","body":"Die US-Notenbank senkt den Leitzins außerplanmäßig um einen halben Prozentpunkt, um die schwächere Konjunktur zu stützen."},
    {"date":"2001-04-18","title":"Fed senkt Zinsen erneut außerplanmäßig","body":"Die Notenbank reagiert mit einer weiteren Zinssenkung um einen halben Prozentpunkt auf die Konjunkturschwäche."},
    {"date":"2001-06-27","title":"Fed senkt den Leitzins auf 3,75 %","body":"Die Zinssenkungsserie des Jahres geht weiter. Viele Internetaktien notieren weit unter ihren Höchstständen."}
  ]$j$::jsonb);

-- 4. Ruhiger Bullenmarkt 2021 / Sparplan-Disziplin (S&P 500 ETF, EUR).
--    2017 and 2019 are before the price history; 2021 is the closest calm year.
SELECT pg_temp.seed_scenario(
  'Ruhiger Bullenmarkt 2021: Sparplan-Disziplin', 'SXR8.DE',
  'Ein ruhiges Börsenjahr: Regelmäßig investieren und Gewinne laufen lassen.',
  $d$## Ausgangslage
Januar 2021: Die Börsen steigen mit kleinen Rücksetzern. Du hast 10.000 € virtuelles Geld und investierst zu Beginn nur einen kleinen Teil in einen S&P-500-ETF (iShares).

## Deine Aufgabe
Baue deine Position Quartal für Quartal planmäßig auf, so wie bei einem Sparplan. Verkaufe nicht bei kleinen Rücksetzern.

## Lernziel
Disziplin schlägt Timing. Regelmäßiges Investieren verteilt das Einstiegsrisiko, und wer in ruhigen Zeiten dabei bleibt, profitiert vom langfristigen Trend.

Nur virtuelles Geld, keine Anlageberatung.$d$,
  DATE '2021-01-04', DATE '2021-12-30', 0.5, 10000, 0.2, 0.05, 150, 250,
  $j$[
    {"kind":"net_buy","from":"2021-01-04","to":"2021-03-31","min":0.1,"weight":1,
     "ok":"Du hast im ersten Quartal investiert.","fail":"Im ersten Quartal hast du zu wenig investiert."},
    {"kind":"net_buy","from":"2021-04-01","to":"2021-06-30","min":0.1,"weight":1,
     "ok":"Du hast im zweiten Quartal nachgelegt.","fail":"Im zweiten Quartal hast du zu wenig nachgekauft."},
    {"kind":"net_buy","from":"2021-07-01","to":"2021-09-30","min":0.1,"weight":1,
     "ok":"Du hast im dritten Quartal nachgelegt.","fail":"Im dritten Quartal hast du zu wenig nachgekauft."},
    {"kind":"net_buy","from":"2021-10-01","to":"2021-12-30","min":0.1,"weight":1,
     "ok":"Du hast auch im vierten Quartal weiter investiert.","fail":"Im vierten Quartal hast du zu wenig nachgekauft."},
    {"kind":"no_sell","from":"2021-01-04","to":"2021-12-30","weight":2,
     "ok":"Du hast nicht verkauft und den Trend mitgenommen.","fail":"Du hast verkauft. Häufiges Umschichten kostet in einem Aufwärtstrend Rendite."}
  ]$j$::jsonb,
  $j$[
    {"date":"2021-03-11","title":"US-Konjunkturpaket über 1,9 Billionen Dollar unterzeichnet","body":"Der American Rescue Plan stützt Haushalte und Wirtschaft. Die Erholung nach der Pandemie gewinnt an Tempo."},
    {"date":"2021-05-12","title":"US-Inflationsrate steigt auf 4,2 %","body":"Die Teuerung liegt deutlich über dem Ziel der Notenbank. Die Börsen geben kurz nach, erholen sich aber."},
    {"date":"2021-09-20","title":"Sorgen um Immobilienkonzern Evergrande belasten die Börsen","body":"Die Schuldenprobleme des chinesischen Konzerns führen zu einem kurzen Kursrückgang an den Märkten."},
    {"date":"2021-11-03","title":"Fed kündigt Rückführung der Anleihekäufe an","body":"Die US-Notenbank beginnt, ihre Anleihekäufe schrittweise zu reduzieren."},
    {"date":"2021-11-26","title":"WHO stuft Omikron als besorgniserregend ein","body":"Die neue Corona-Variante löst einen Kursrutsch aus. Ruhige Anleger bleiben bei ihrem Plan."},
    {"date":"2021-12-15","title":"Fed beschleunigt Rückführung der Anleihekäufe","body":"Die Notenbank signalisiert außerdem Zinserhöhungen für 2022."}
  ]$j$::jsonb);

-- 5. Einzelaktie mit hoher Schwankung: NVIDIA 2022/23
SELECT pg_temp.seed_scenario(
  'Achterbahn-Aktie: NVIDIA 2022/23', 'NVDA',
  'Eine einzelne Aktie halbiert sich und erholt sich dann kräftig: Wie viel Risiko hältst du aus?',
  $d$## Ausgangslage
Januar 2022: Du hast 10.000 € virtuelles Geld und investierst die Hälfte in die Aktie des Chipherstellers NVIDIA, den Rest hältst du als Cash.

## Deine Aufgabe
Die Aktie schwankt stark. Halte deine Positionsgröße im Rahmen, damit du auch tiefe Kursrückgänge aushältst.

## Lernziel
Einzelaktien können kurzfristig stark fallen und stark steigen. Positionsgrößen und Streuung bestimmen, ob du ruhig bleibst.

Nur virtuelles Geld, keine Anlageberatung.$d$,
  DATE '2022-01-03', DATE '2023-06-30', 0.5, 10000, 0.5, 0, 150, 250,
  $j$[
    {"kind":"exposure_band","from":"2022-01-03","to":"2023-06-30","min":0.25,"max":0.75,"weight":2,
     "ok":"Dein Anteil an der Einzelaktie blieb im Korridor von 25 bis 75 %. So bleibt das Risiko tragbar.",
     "fail":"Dein Anteil an der Einzelaktie lag oft außerhalb von 25 bis 75 %. Sehr große oder sehr kleine Positionen verändern das Risiko stark."}
  ]$j$::jsonb,
  $j$[
    {"date":"2022-02-24","title":"Russland greift die Ukraine an","body":"Der Kriegsbeginn belastet die Börsen weltweit, Energiepreise steigen stark."},
    {"date":"2022-03-16","title":"Fed erhöht erstmals seit 2018 den Leitzins","body":"Die US-Notenbank hebt den Leitzins um 0,25 Prozentpunkte an. Wachstumsaktien stehen unter Druck."},
    {"date":"2022-06-15","title":"Fed erhöht den Leitzins um 0,75 Prozentpunkte","body":"Es ist die größte Zinserhöhung seit 1994. Die Börsen geben weiter nach."},
    {"date":"2022-11-30","title":"OpenAI veröffentlicht ChatGPT","body":"Der KI-Chatbot erreicht schnell viele Nutzer und lenkt die Aufmerksamkeit auf die Nachfrage nach Rechenleistung."},
    {"date":"2023-05-24","title":"NVIDIA hebt die Umsatzprognose deutlich an","body":"Mit den Quartalszahlen verweist das Unternehmen auf hohe Nachfrage nach KI-Chips. Die Aktie springt am Folgetag stark."}
  ]$j$::jsonb);
