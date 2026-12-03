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
-- English texts: rules carry "en": {feedback_ok, feedback_fail}, events
-- "en": {title, body}, the scenario p_en_*; stored in translations (German
-- columns stay the source/fallback). Existing DBs got them via
-- migrations/2026-12-24_scenario_translations.sql.
-- Virtual money only.
-- =============================================================================

CREATE OR REPLACE FUNCTION pg_temp.seed_scenario(
  p_title text, p_symbol text, p_summary text, p_description text,
  p_start date, p_end date, p_seconds_per_day numeric, p_cash numeric,
  p_exposure numeric, p_min_return numeric, p_reward numeric, p_bonus numeric,
  p_rules jsonb, p_events jsonb,
  p_en_title text, p_en_summary text, p_en_description text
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
      reward_virtual_cash, bonus_virtual_cash, translations)
    VALUES (p_title, p_summary, p_description, v_asset, p_start, p_end,
      p_seconds_per_day, p_cash, p_exposure, p_min_return, p_reward, p_bonus,
      jsonb_build_object('en', jsonb_build_object(
        'title', p_en_title, 'summary', p_en_summary, 'description_md', p_en_description)))
    RETURNING id INTO v_id;

    INSERT INTO depots.scenario_rules (scenario_id, kind, from_date, to_date, min_value, max_value,
      weight, feedback_ok, feedback_fail, translations)
    SELECT v_id, r->>'kind', (r->>'from')::date, (r->>'to')::date,
           (r->>'min')::numeric, (r->>'max')::numeric, COALESCE((r->>'weight')::numeric, 1),
           r->>'ok', r->>'fail',
           CASE WHEN r ? 'en' THEN jsonb_build_object('en', r->'en') ELSE '{}'::jsonb END
    FROM jsonb_array_elements(p_rules) r;

    INSERT INTO depots.scenario_events (scenario_id, event_date, title, body, translations)
    SELECT v_id, (e->>'date')::date, e->>'title', e->>'body',
           CASE WHEN e ? 'en' THEN jsonb_build_object('en', e->'en') ELSE '{}'::jsonb END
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
     "fail":"Du hast in der akuten Panikphase nach der Lehman-Pleite verkauft. Dadurch hast du Verluste festgeschrieben und die spätere Erholung nur teilweise mitgenommen.",
     "en":{"feedback_ok":"You did not sell in the weeks after the Lehman collapse. Panic selling turns paper losses into real losses.",
           "feedback_fail":"You sold during the acute panic after the Lehman collapse. That locked in your losses, and you only partly caught the later recovery."}},
    {"kind":"exposure_band","from":"2008-06-02","to":"2009-06-30","min":0.4,"max":1,"weight":1,
     "ok":"Dein Aktienanteil blieb im Korridor von 40 bis 100 %. Du warst durchgehend investiert.",
     "fail":"Dein Aktienanteil fiel zeitweise unter 40 %. Wer zu stark aus dem Markt geht, verpasst die Erholung.",
     "en":{"feedback_ok":"Your stock allocation stayed within the 40 to 100% range. You stayed invested throughout.",
           "feedback_fail":"Your stock allocation dropped below 40% at times. Pulling too far out of the market means missing the recovery."}},
    {"kind":"net_buy","from":"2009-03-01","to":"2009-06-30","min":0.1,"weight":1,
     "ok":"Du hast im Frühjahr 2009 nachgekauft, als die Kurse niedrig waren.",
     "fail":"Du hast im Frühjahr 2009 kaum nachgekauft. Gerade nach starken Kursverlusten können Zukäufe langfristig helfen.",
     "en":{"feedback_ok":"You bought more in spring 2009, when prices were low.",
           "feedback_fail":"You barely bought more in spring 2009. Buying after steep price drops in particular can pay off in the long run."}}
  ]$j$::jsonb,
  $j$[
    {"date":"2008-09-07","title":"US-Regierung stellt Fannie Mae und Freddie Mac unter Aufsicht","body":"Die beiden großen Hypothekenfinanzierer werden unter staatliche Zwangsverwaltung gestellt. Die Sorge vor einer Ausweitung der Immobilienkrise wächst.",
     "en":{"title":"US government places Fannie Mae and Freddie Mac under conservatorship","body":"The two large mortgage financiers are placed under government control. Fears that the housing crisis will spread are growing."}},
    {"date":"2008-09-15","title":"Lehman Brothers meldet Insolvenz an","body":"Die US-Investmentbank ist pleite, ein Rettungsversuch der Regierung bleibt aus. Die Märkte reagieren mit starken Kursverlusten.",
     "en":{"title":"Lehman Brothers files for bankruptcy","body":"The US investment bank is bust, and the government does not step in to rescue it. Markets react with heavy losses."}},
    {"date":"2008-09-16","title":"US-Notenbank stützt Versicherer AIG","body":"Die Fed stellt AIG einen Notkredit bereit, um eine weitere Kettenreaktion im Finanzsystem zu verhindern.",
     "en":{"title":"US Federal Reserve props up insurer AIG","body":"The Fed gives AIG an emergency loan to prevent a further chain reaction in the financial system."}},
    {"date":"2008-09-29","title":"US-Repräsentantenhaus lehnt Rettungspaket ab","body":"Das geplante Bankenrettungspaket scheitert zunächst im Kongress. Die US-Börsen erleben einen der größten Tagesverluste ihrer Geschichte.",
     "en":{"title":"US House of Representatives rejects bailout package","body":"The planned bank bailout initially fails in Congress. US stock markets suffer one of the largest one-day losses in their history."}},
    {"date":"2008-10-03","title":"US-Rettungsprogramm TARP tritt in Kraft","body":"Nach einer zweiten Abstimmung unterzeichnet der Präsident das Rettungspaket für den Finanzsektor.",
     "en":{"title":"US bailout program TARP takes effect","body":"After a second vote, the President signs the rescue package for the financial sector."}},
    {"date":"2008-10-08","title":"Notenbanken senken weltweit gemeinsam die Zinsen","body":"Fed, EZB und weitere Zentralbanken reagieren koordiniert auf die Krise und senken die Leitzinsen.",
     "en":{"title":"Central banks cut interest rates together worldwide","body":"The Fed, the ECB and other central banks respond to the crisis in a coordinated move and cut their key rates."}},
    {"date":"2008-12-16","title":"Fed senkt Leitzins auf nahe null","body":"Die US-Notenbank setzt den Leitzins auf 0 bis 0,25 %. Weitere Maßnahmen zur Stützung der Wirtschaft folgen.",
     "en":{"title":"Fed cuts key rate to near zero","body":"The US central bank sets its key rate at 0 to 0.25%. Further measures to support the economy follow."}},
    {"date":"2009-03-09","title":"Der S&P 500 erreicht sein Krisentief","body":"Der Index schließt bei 676,53 Punkten auf dem tiefsten Stand der Krise. Wer hier verkauft hat, verpasste die folgende Erholung.",
     "en":{"title":"The S&P 500 hits its crisis low","body":"The index closes at 676.53 points, its lowest level of the crisis. Anyone who sold here missed the recovery that followed."}},
    {"date":"2009-03-18","title":"Fed kündigt Ankauf von Staatsanleihen an","body":"Die US-Notenbank will in großem Umfang Anleihen kaufen, um die Zinsen zu drücken und die Wirtschaft zu stützen.",
     "en":{"title":"Fed announces purchases of government bonds","body":"The US central bank plans to buy bonds on a large scale to push down interest rates and support the economy."}},
    {"date":"2009-05-07","title":"Ergebnisse der Bankenstresstests veröffentlicht","body":"Die US-Aufsicht legt die Ergebnisse der Stresstests großer Banken vor. Das Vertrauen in den Finanzsektor kehrt langsam zurück.",
     "en":{"title":"Bank stress test results published","body":"US regulators release the results of the stress tests of major banks. Confidence in the financial sector slowly returns."}}
  ]$j$::jsonb,
  $e$2008 Financial Crisis$e$,
  $e$Lehman collapse, bank bailouts and a market bottom: how do you act in the biggest crash since 1929?$e$,
  $d$## Starting point
June 2008: The US housing bubble is bursting and banks are starting to wobble. You manage €10,000 in virtual money and hold an S&P 500 ETF (iShares IVV) plus a cash reserve.

## Your task
Prices will fall sharply over the coming months and recover later. Make your decisions calmly and according to plan.

## Learning goal
Selling everything in a panic locks in the loss and misses the recovery. A minimum share of stocks and buying more during the crisis (rebalancing) are part of a long-term strategy.

Virtual money only, not investment advice.$d$);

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
     "fail":"Du hast im Crash verkauft. Dadurch wurden Buchverluste zu echten Verlusten und die schnelle Erholung nur teilweise mitgenommen.",
     "en":{"feedback_ok":"You did not sell during the crash and caught the recovery.",
           "feedback_fail":"You sold during the crash. That turned paper losses into real losses, and you only partly caught the quick recovery."}},
    {"kind":"exposure_band","from":"2020-02-20","to":"2020-09-30","min":0.8,"max":1,"weight":1,
     "ok":"Dein Aktienanteil blieb durchgehend hoch. Du warst bei der Erholung dabei.",
     "fail":"Dein Aktienanteil fiel zeitweise unter 80 %. Ein zu niedriger Anteil kostet in der Erholung Rendite.",
     "en":{"feedback_ok":"Your stock allocation stayed high throughout. You were invested for the recovery.",
           "feedback_fail":"Your stock allocation dropped below 80% at times. Too low an allocation costs returns during the recovery."}}
  ]$j$::jsonb,
  $j$[
    {"date":"2020-01-23","title":"China riegelt die Stadt Wuhan ab","body":"Wegen eines neuartigen Coronavirus werden Verkehrsverbindungen der Millionenstadt gekappt. Die Börsen reagieren zunächst verhalten.",
     "en":{"title":"China locks down the city of Wuhan","body":"Because of a novel coronavirus, transport links to the city of millions are cut. Stock markets initially react with restraint."}},
    {"date":"2020-03-11","title":"WHO erklärt Corona zur Pandemie","body":"Die Weltgesundheitsorganisation stuft die Ausbreitung des Virus offiziell als Pandemie ein. Die Börsen geben weiter nach.",
     "en":{"title":"WHO declares coronavirus a pandemic","body":"The World Health Organization officially classifies the spread of the virus as a pandemic. Stock markets keep falling."}},
    {"date":"2020-03-15","title":"Fed senkt Leitzins auf nahe null","body":"Die US-Notenbank senkt den Leitzins auf 0 bis 0,25 % und kündigt Anleihekäufe an.",
     "en":{"title":"Fed cuts key rate to near zero","body":"The US central bank cuts its key rate to 0 to 0.25% and announces bond purchases."}},
    {"date":"2020-03-16","title":"Schwarzer Montag an den Börsen","body":"Die Aktienmärkte brechen weltweit massiv ein. Der Dow Jones erlebt seinen größten Tagesverlust seit 1987.",
     "en":{"title":"Black Monday on the stock markets","body":"Stock markets plunge worldwide. The Dow Jones suffers its biggest one-day loss since 1987."}},
    {"date":"2020-03-23","title":"Der Markt erreicht sein Tief","body":"Die US-Börsen schließen auf dem tiefsten Stand des Crashs. Die Fed kündigt unbegrenzte Anleihekäufe an.",
     "en":{"title":"The market hits its low","body":"US stock markets close at the lowest level of the crash. The Fed announces unlimited bond purchases."}},
    {"date":"2020-03-27","title":"US-Hilfspaket über 2 Billionen Dollar beschlossen","body":"Der US-Präsident unterzeichnet das CARES-Gesetz mit Hilfen für Haushalte und Unternehmen.",
     "en":{"title":"US passes $2 trillion relief package","body":"The US President signs the CARES Act with aid for households and businesses."}},
    {"date":"2020-08-18","title":"S&P 500 erreicht neues Rekordhoch","body":"Rund fünf Monate nach dem Crash übertrifft der US-Index sein Hoch vom Februar. Wer durchgehalten hat, wurde belohnt.",
     "en":{"title":"S&P 500 hits a new all-time high","body":"About five months after the crash, the US index surpasses its February high. Those who held on were rewarded."}}
  ]$j$::jsonb,
  $e$2020 Corona Crash$e$,
  $e$The fastest stock market crash in history and the quick recovery: will you keep your nerve?$e$,
  $d$## Starting point
January 2020: You have €10,000 in virtual money, fully invested in a global ETF (iShares MSCI World). First reports of a new virus are coming out of China.

## Your task
Over the next few weeks, prices will plunge. Decide whether to hold, sell or buy more.

## Learning goal
Panic selling at the bottom is one of the most expensive mistakes. Prices recovered within a few months. Broadly diversified ETFs reward patience.

Virtual money only, not investment advice.$d$);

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
     "fail":"Du hast zeitweise mehr als 60 % in der Einzelaktie gehalten. Eine große Position erhöht das Risiko bei einem Kursverfall stark.",
     "en":{"feedback_ok":"You limited the share of the single stock after the peak and kept your concentration risk low.",
           "feedback_fail":"At times you held more than 60% in the single stock. A large position greatly increases the risk when prices fall."}}
  ]$j$::jsonb,
  $j$[
    {"date":"2000-03-10","title":"Der NASDAQ Composite erreicht sein Rekordhoch","body":"Der Technologieindex schließt über 5.000 Punkten. Es ist das Hoch der Dotcom-Blase.",
     "en":{"title":"The NASDAQ Composite hits its all-time high","body":"The tech index closes above 5,000 points. It marks the peak of the dotcom bubble."}},
    {"date":"2000-04-14","title":"NASDAQ verliert an einem Tag fast 10 %","body":"Der Technologieindex erlebt einen der größten Tagesverluste seiner Geschichte. Die Kursverluste von Internetwerten setzen sich fort.",
     "en":{"title":"NASDAQ loses almost 10% in one day","body":"The tech index suffers one of the largest one-day losses in its history. Internet stocks keep falling."}},
    {"date":"2000-05-16","title":"Fed erhöht den Leitzins auf 6,5 %","body":"Die US-Notenbank hebt den Leitzins zum sechsten Mal innerhalb eines Jahres an.",
     "en":{"title":"Fed raises key rate to 6.5%","body":"The US central bank raises its key rate for the sixth time within a year."}},
    {"date":"2001-01-03","title":"Überraschende Zinssenkung der Fed","body":"Die US-Notenbank senkt den Leitzins außerplanmäßig um einen halben Prozentpunkt, um die schwächere Konjunktur zu stützen.",
     "en":{"title":"Surprise rate cut by the Fed","body":"The US central bank cuts its key rate by half a percentage point outside its regular schedule to support the weakening economy."}},
    {"date":"2001-04-18","title":"Fed senkt Zinsen erneut außerplanmäßig","body":"Die Notenbank reagiert mit einer weiteren Zinssenkung um einen halben Prozentpunkt auf die Konjunkturschwäche.",
     "en":{"title":"Fed cuts rates again outside its schedule","body":"The central bank responds to the economic slowdown with another cut of half a percentage point."}},
    {"date":"2001-06-27","title":"Fed senkt den Leitzins auf 3,75 %","body":"Die Zinssenkungsserie des Jahres geht weiter. Viele Internetaktien notieren weit unter ihren Höchstständen.",
     "en":{"title":"Fed cuts key rate to 3.75%","body":"This year's series of rate cuts continues. Many internet stocks trade far below their highs."}}
  ]$j$::jsonb,
  $e$2000 Dotcom Bubble$e$,
  $e$Internet euphoria and the bursting bubble: what happens to a single stock when the mood turns?$e$,
  $d$## Starting point
October 1999: Internet companies are soaring on the stock market, many without any profits. You have €10,000 in virtual money and buy Amazon stock, a symbol of the dotcom era.

## Your task
NASDAQ prices peak in March 2000 and then fall for a long time. Manage how much of your money is in this single stock.

## Learning goal
Single stocks can take years to make up their losses, or never do. Broad diversification and limits on individual positions protect against concentration risk.

Virtual money only, not investment advice.$d$);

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
     "ok":"Du hast im ersten Quartal investiert.","fail":"Im ersten Quartal hast du zu wenig investiert.",
     "en":{"feedback_ok":"You invested in the first quarter.",
           "feedback_fail":"You invested too little in the first quarter."}},
    {"kind":"net_buy","from":"2021-04-01","to":"2021-06-30","min":0.1,"weight":1,
     "ok":"Du hast im zweiten Quartal nachgelegt.","fail":"Im zweiten Quartal hast du zu wenig nachgekauft.",
     "en":{"feedback_ok":"You added to your position in the second quarter.",
           "feedback_fail":"You bought too little in the second quarter."}},
    {"kind":"net_buy","from":"2021-07-01","to":"2021-09-30","min":0.1,"weight":1,
     "ok":"Du hast im dritten Quartal nachgelegt.","fail":"Im dritten Quartal hast du zu wenig nachgekauft.",
     "en":{"feedback_ok":"You added to your position in the third quarter.",
           "feedback_fail":"You bought too little in the third quarter."}},
    {"kind":"net_buy","from":"2021-10-01","to":"2021-12-30","min":0.1,"weight":1,
     "ok":"Du hast auch im vierten Quartal weiter investiert.","fail":"Im vierten Quartal hast du zu wenig nachgekauft.",
     "en":{"feedback_ok":"You kept investing in the fourth quarter too.",
           "feedback_fail":"You bought too little in the fourth quarter."}},
    {"kind":"no_sell","from":"2021-01-04","to":"2021-12-30","weight":2,
     "ok":"Du hast nicht verkauft und den Trend mitgenommen.","fail":"Du hast verkauft. Häufiges Umschichten kostet in einem Aufwärtstrend Rendite.",
     "en":{"feedback_ok":"You did not sell and rode the trend.",
           "feedback_fail":"You sold. Frequent reshuffling costs returns in an uptrend."}}
  ]$j$::jsonb,
  $j$[
    {"date":"2021-03-11","title":"US-Konjunkturpaket über 1,9 Billionen Dollar unterzeichnet","body":"Der American Rescue Plan stützt Haushalte und Wirtschaft. Die Erholung nach der Pandemie gewinnt an Tempo.",
     "en":{"title":"US signs $1.9 trillion stimulus package","body":"The American Rescue Plan supports households and the economy. The post-pandemic recovery picks up speed."}},
    {"date":"2021-05-12","title":"US-Inflationsrate steigt auf 4,2 %","body":"Die Teuerung liegt deutlich über dem Ziel der Notenbank. Die Börsen geben kurz nach, erholen sich aber.",
     "en":{"title":"US inflation rises to 4.2%","body":"Inflation is well above the central bank's target. Stock markets dip briefly but recover."}},
    {"date":"2021-09-20","title":"Sorgen um Immobilienkonzern Evergrande belasten die Börsen","body":"Die Schuldenprobleme des chinesischen Konzerns führen zu einem kurzen Kursrückgang an den Märkten.",
     "en":{"title":"Worries about property giant Evergrande weigh on markets","body":"The Chinese company's debt problems lead to a brief market downturn."}},
    {"date":"2021-11-03","title":"Fed kündigt Rückführung der Anleihekäufe an","body":"Die US-Notenbank beginnt, ihre Anleihekäufe schrittweise zu reduzieren.",
     "en":{"title":"Fed announces tapering of bond purchases","body":"The US central bank begins to gradually reduce its bond purchases."}},
    {"date":"2021-11-26","title":"WHO stuft Omikron als besorgniserregend ein","body":"Die neue Corona-Variante löst einen Kursrutsch aus. Ruhige Anleger bleiben bei ihrem Plan.",
     "en":{"title":"WHO classifies Omicron as a variant of concern","body":"The new coronavirus variant triggers a sell-off. Calm investors stick to their plan."}},
    {"date":"2021-12-15","title":"Fed beschleunigt Rückführung der Anleihekäufe","body":"Die Notenbank signalisiert außerdem Zinserhöhungen für 2022.",
     "en":{"title":"Fed speeds up tapering of bond purchases","body":"The central bank also signals interest rate hikes for 2022."}}
  ]$j$::jsonb,
  $e$Calm Bull Market 2021: Savings Plan Discipline$e$,
  $e$A calm year on the stock market: invest regularly and let your gains run.$e$,
  $d$## Starting point
January 2021: Markets are rising with only small pullbacks. You have €10,000 in virtual money and initially invest only a small part of it in an S&P 500 ETF (iShares).

## Your task
Build up your position quarter by quarter according to plan, just like a savings plan. Don't sell on small pullbacks.

## Learning goal
Discipline beats timing. Investing regularly spreads your entry risk, and those who stay the course in calm times benefit from the long-term trend.

Virtual money only, not investment advice.$d$);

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
     "fail":"Dein Anteil an der Einzelaktie lag oft außerhalb von 25 bis 75 %. Sehr große oder sehr kleine Positionen verändern das Risiko stark.",
     "en":{"feedback_ok":"Your share in the single stock stayed within the 25 to 75% range. That keeps the risk manageable.",
           "feedback_fail":"Your share in the single stock was often outside the 25 to 75% range. Very large or very small positions change the risk considerably."}}
  ]$j$::jsonb,
  $j$[
    {"date":"2022-02-24","title":"Russland greift die Ukraine an","body":"Der Kriegsbeginn belastet die Börsen weltweit, Energiepreise steigen stark.",
     "en":{"title":"Russia invades Ukraine","body":"The start of the war weighs on stock markets worldwide, and energy prices rise sharply."}},
    {"date":"2022-03-16","title":"Fed erhöht erstmals seit 2018 den Leitzins","body":"Die US-Notenbank hebt den Leitzins um 0,25 Prozentpunkte an. Wachstumsaktien stehen unter Druck.",
     "en":{"title":"Fed raises key rate for the first time since 2018","body":"The US central bank raises its key rate by 0.25 percentage points. Growth stocks come under pressure."}},
    {"date":"2022-06-15","title":"Fed erhöht den Leitzins um 0,75 Prozentpunkte","body":"Es ist die größte Zinserhöhung seit 1994. Die Börsen geben weiter nach.",
     "en":{"title":"Fed raises key rate by 0.75 percentage points","body":"It is the largest rate hike since 1994. Stock markets keep falling."}},
    {"date":"2022-11-30","title":"OpenAI veröffentlicht ChatGPT","body":"Der KI-Chatbot erreicht schnell viele Nutzer und lenkt die Aufmerksamkeit auf die Nachfrage nach Rechenleistung.",
     "en":{"title":"OpenAI releases ChatGPT","body":"The AI chatbot quickly gains many users and draws attention to the demand for computing power."}},
    {"date":"2023-05-24","title":"NVIDIA hebt die Umsatzprognose deutlich an","body":"Mit den Quartalszahlen verweist das Unternehmen auf hohe Nachfrage nach KI-Chips. Die Aktie springt am Folgetag stark.",
     "en":{"title":"NVIDIA raises its revenue forecast significantly","body":"With its quarterly results, the company points to strong demand for AI chips. The stock jumps sharply the following day."}}
  ]$j$::jsonb,
  $e$Roller-Coaster Stock: NVIDIA 2022/23$e$,
  $e$A single stock halves and then rebounds strongly: how much risk can you handle?$e$,
  $d$## Starting point
January 2022: You have €10,000 in virtual money and invest half of it in shares of chipmaker NVIDIA; you keep the rest in cash.

## Your task
The stock swings heavily. Keep your position size in check so you can sit through deep price drops.

## Learning goal
Single stocks can fall sharply and rise sharply in the short term. Position sizes and diversification determine whether you stay calm.

Virtual money only, not investment advice.$d$);
