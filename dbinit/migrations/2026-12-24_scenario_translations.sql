-- =============================================================================
-- MIGRATION 2026-12-24: scenario translations
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-24_scenario_translations.sql
--
-- Adds translations jsonb NOT NULL DEFAULT '{}' (+ CHECK: an object whose only
-- allowed key is "en") to depots.scenarios, scenario_rules and scenario_events;
-- the German text columns stay the source and the fallback. save_scenario,
-- read_scenario_state and read_scenario_result pass translations through
-- (signatures unchanged). Fills the English texts of the seeded default
-- scenarios (dbinit/seed/scenarios.sql) only where translations is still '{}'
-- and the German texts are unchanged. The guard triggers need no change:
-- they only freeze mechanics. Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on
BEGIN;

ALTER TABLE depots.scenarios       ADD COLUMN IF NOT EXISTS translations jsonb NOT NULL DEFAULT '{}';
ALTER TABLE depots.scenario_rules  ADD COLUMN IF NOT EXISTS translations jsonb NOT NULL DEFAULT '{}';
ALTER TABLE depots.scenario_events ADD COLUMN IF NOT EXISTS translations jsonb NOT NULL DEFAULT '{}';

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['scenarios', 'scenario_rules', 'scenario_events'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_constraint
                   WHERE conname = t || '_translations_check'
                     AND conrelid = ('depots.' || t)::regclass) THEN
      EXECUTE format($f$ALTER TABLE depots.%I ADD CONSTRAINT %I
        CHECK (jsonb_typeof(translations) = 'object' AND translations - 'en' = '{}'::jsonb)$f$,
        t, t || '_translations_check');
    END IF;
  END LOOP;
END $$;

\ir ../04-functions/depots/save_scenario.sql
\ir ../04-functions/depots/read_scenario_state.sql
\ir ../04-functions/depots/read_scenario_result.sql

-- English texts of the seeded scenarios (same texts as dbinit/seed/scenarios.sql)
-- scenarios: only while all German texts are still the seeded ones
UPDATE depots.scenarios s
SET translations = jsonb_build_object('en', jsonb_build_object(
      'title', v.en_title, 'summary', v.en_summary, 'description_md', v.en_description))
FROM (VALUES
  ($t$Finanzkrise 2008$t$,
   $t$Lehman-Pleite, Bankenrettung und Börsentief: Wie verhältst du dich im größten Crash seit 1929?$t$,
   $t$## Ausgangslage
Juni 2008: Die Immobilienblase in den USA platzt, Banken geraten ins Wanken. Du verwaltest 10.000 € virtuelles Geld und hältst einen S&P-500-ETF (iShares IVV) sowie eine Cash-Reserve.

## Deine Aufgabe
Die Kurse werden in den kommenden Monaten stark fallen und sich später wieder erholen. Triff deine Entscheidungen ruhig und nach Plan.

## Lernziel
Wer in der Panik alles verkauft, realisiert den Verlust und verpasst die Erholung. Ein Mindestanteil an Aktien und das Nachkaufen in der Krise (Rebalancing) sind Teil einer langfristigen Strategie.

Nur virtuelles Geld, keine Anlageberatung.$t$,
   $t$2008 Financial Crisis$t$,
   $t$Lehman collapse, bank bailouts and a market bottom: how do you act in the biggest crash since 1929?$t$,
   $t$## Starting point
June 2008: The US housing bubble is bursting and banks are starting to wobble. You manage €10,000 in virtual money and hold an S&P 500 ETF (iShares IVV) plus a cash reserve.

## Your task
Prices will fall sharply over the coming months and recover later. Make your decisions calmly and according to plan.

## Learning goal
Selling everything in a panic locks in the loss and misses the recovery. A minimum share of stocks and buying more during the crisis (rebalancing) are part of a long-term strategy.

Virtual money only, not investment advice.$t$),
  ($t$Corona-Crash 2020$t$,
   $t$Der schnellste Börsencrash der Geschichte und die rasche Erholung: Behältst du die Nerven?$t$,
   $t$## Ausgangslage
Januar 2020: Du hast 10.000 € virtuelles Geld und bist vollständig in einem Welt-ETF (iShares MSCI World) investiert. Aus China kommen erste Meldungen über ein neues Virus.

## Deine Aufgabe
In den nächsten Wochen werden die Kurse stark einbrechen. Entscheide, ob du hältst, verkaufst oder nachkaufst.

## Lernziel
Panikverkäufe im Tief sind einer der teuersten Fehler. Die Kurse erholten sich innerhalb weniger Monate. Breit gestreute ETFs belohnen Geduld.

Nur virtuelles Geld, keine Anlageberatung.$t$,
   $t$2020 Corona Crash$t$,
   $t$The fastest stock market crash in history and the quick recovery: will you keep your nerve?$t$,
   $t$## Starting point
January 2020: You have €10,000 in virtual money, fully invested in a global ETF (iShares MSCI World). First reports of a new virus are coming out of China.

## Your task
Over the next few weeks, prices will plunge. Decide whether to hold, sell or buy more.

## Learning goal
Panic selling at the bottom is one of the most expensive mistakes. Prices recovered within a few months. Broadly diversified ETFs reward patience.

Virtual money only, not investment advice.$t$),
  ($t$Dotcom-Blase 2000$t$,
   $t$Internet-Euphorie und Platzen der Blase: Was passiert mit einer einzelnen Aktie, wenn die Stimmung kippt?$t$,
   $t$## Ausgangslage
Oktober 1999: Internetfirmen steigen an der Börse rasant, viele ohne Gewinne. Du hast 10.000 € virtuelles Geld und kaufst die Amazon-Aktie, die für die Dotcom-Zeit steht.

## Deine Aufgabe
Die Kurse am NASDAQ erreichen im März 2000 ihr Hoch und fallen danach lange. Steuere, wie viel deines Geldes in der einzelnen Aktie steckt.

## Lernziel
Einzelne Aktien können Jahre brauchen, um Verluste auszugleichen, oder gar nie. Breite Streuung und eine Begrenzung einzelner Positionen schützen vor Klumpenrisiken.

Nur virtuelles Geld, keine Anlageberatung.$t$,
   $t$2000 Dotcom Bubble$t$,
   $t$Internet euphoria and the bursting bubble: what happens to a single stock when the mood turns?$t$,
   $t$## Starting point
October 1999: Internet companies are soaring on the stock market, many without any profits. You have €10,000 in virtual money and buy Amazon stock, a symbol of the dotcom era.

## Your task
NASDAQ prices peak in March 2000 and then fall for a long time. Manage how much of your money is in this single stock.

## Learning goal
Single stocks can take years to make up their losses, or never do. Broad diversification and limits on individual positions protect against concentration risk.

Virtual money only, not investment advice.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$,
   $t$Ein ruhiges Börsenjahr: Regelmäßig investieren und Gewinne laufen lassen.$t$,
   $t$## Ausgangslage
Januar 2021: Die Börsen steigen mit kleinen Rücksetzern. Du hast 10.000 € virtuelles Geld und investierst zu Beginn nur einen kleinen Teil in einen S&P-500-ETF (iShares).

## Deine Aufgabe
Baue deine Position Quartal für Quartal planmäßig auf, so wie bei einem Sparplan. Verkaufe nicht bei kleinen Rücksetzern.

## Lernziel
Disziplin schlägt Timing. Regelmäßiges Investieren verteilt das Einstiegsrisiko, und wer in ruhigen Zeiten dabei bleibt, profitiert vom langfristigen Trend.

Nur virtuelles Geld, keine Anlageberatung.$t$,
   $t$Calm Bull Market 2021: Savings Plan Discipline$t$,
   $t$A calm year on the stock market: invest regularly and let your gains run.$t$,
   $t$## Starting point
January 2021: Markets are rising with only small pullbacks. You have €10,000 in virtual money and initially invest only a small part of it in an S&P 500 ETF (iShares).

## Your task
Build up your position quarter by quarter according to plan, just like a savings plan. Don't sell on small pullbacks.

## Learning goal
Discipline beats timing. Investing regularly spreads your entry risk, and those who stay the course in calm times benefit from the long-term trend.

Virtual money only, not investment advice.$t$),
  ($t$Achterbahn-Aktie: NVIDIA 2022/23$t$,
   $t$Eine einzelne Aktie halbiert sich und erholt sich dann kräftig: Wie viel Risiko hältst du aus?$t$,
   $t$## Ausgangslage
Januar 2022: Du hast 10.000 € virtuelles Geld und investierst die Hälfte in die Aktie des Chipherstellers NVIDIA, den Rest hältst du als Cash.

## Deine Aufgabe
Die Aktie schwankt stark. Halte deine Positionsgröße im Rahmen, damit du auch tiefe Kursrückgänge aushältst.

## Lernziel
Einzelaktien können kurzfristig stark fallen und stark steigen. Positionsgrößen und Streuung bestimmen, ob du ruhig bleibst.

Nur virtuelles Geld, keine Anlageberatung.$t$,
   $t$Roller-Coaster Stock: NVIDIA 2022/23$t$,
   $t$A single stock halves and then rebounds strongly: how much risk can you handle?$t$,
   $t$## Starting point
January 2022: You have €10,000 in virtual money and invest half of it in shares of chipmaker NVIDIA; you keep the rest in cash.

## Your task
The stock swings heavily. Keep your position size in check so you can sit through deep price drops.

## Learning goal
Single stocks can fall sharply and rise sharply in the short term. Position sizes and diversification determine whether you stay calm.

Virtual money only, not investment advice.$t$)
) AS v (title, summary, description_md, en_title, en_summary, en_description)
WHERE s.title = v.title AND s.summary = v.summary AND s.description_md = v.description_md
  AND s.translations = '{}'::jsonb;

-- rules: matched by scenario title, kind, window and the seeded German feedback
UPDATE depots.scenario_rules ru
SET translations = jsonb_build_object('en', jsonb_build_object(
      'feedback_ok', v.en_ok, 'feedback_fail', v.en_fail))
FROM depots.scenarios s, (VALUES
  ($t$Finanzkrise 2008$t$, 'no_sell', DATE '2008-09-15', DATE '2008-10-31',
   $t$Du hast in den Wochen nach der Lehman-Pleite nicht verkauft. Panikverkäufe machen Buchverluste zu echten Verlusten.$t$,
   $t$Du hast in der akuten Panikphase nach der Lehman-Pleite verkauft. Dadurch hast du Verluste festgeschrieben und die spätere Erholung nur teilweise mitgenommen.$t$,
   $t$You did not sell in the weeks after the Lehman collapse. Panic selling turns paper losses into real losses.$t$,
   $t$You sold during the acute panic after the Lehman collapse. That locked in your losses, and you only partly caught the later recovery.$t$),
  ($t$Finanzkrise 2008$t$, 'exposure_band', DATE '2008-06-02', DATE '2009-06-30',
   $t$Dein Aktienanteil blieb im Korridor von 40 bis 100 %. Du warst durchgehend investiert.$t$,
   $t$Dein Aktienanteil fiel zeitweise unter 40 %. Wer zu stark aus dem Markt geht, verpasst die Erholung.$t$,
   $t$Your stock allocation stayed within the 40 to 100% range. You stayed invested throughout.$t$,
   $t$Your stock allocation dropped below 40% at times. Pulling too far out of the market means missing the recovery.$t$),
  ($t$Finanzkrise 2008$t$, 'net_buy', DATE '2009-03-01', DATE '2009-06-30',
   $t$Du hast im Frühjahr 2009 nachgekauft, als die Kurse niedrig waren.$t$,
   $t$Du hast im Frühjahr 2009 kaum nachgekauft. Gerade nach starken Kursverlusten können Zukäufe langfristig helfen.$t$,
   $t$You bought more in spring 2009, when prices were low.$t$,
   $t$You barely bought more in spring 2009. Buying after steep price drops in particular can pay off in the long run.$t$),
  ($t$Corona-Crash 2020$t$, 'no_sell', DATE '2020-02-20', DATE '2020-04-30',
   $t$Du hast während des Crashs nicht verkauft und die Erholung mitgenommen.$t$,
   $t$Du hast im Crash verkauft. Dadurch wurden Buchverluste zu echten Verlusten und die schnelle Erholung nur teilweise mitgenommen.$t$,
   $t$You did not sell during the crash and caught the recovery.$t$,
   $t$You sold during the crash. That turned paper losses into real losses, and you only partly caught the quick recovery.$t$),
  ($t$Corona-Crash 2020$t$, 'exposure_band', DATE '2020-02-20', DATE '2020-09-30',
   $t$Dein Aktienanteil blieb durchgehend hoch. Du warst bei der Erholung dabei.$t$,
   $t$Dein Aktienanteil fiel zeitweise unter 80 %. Ein zu niedriger Anteil kostet in der Erholung Rendite.$t$,
   $t$Your stock allocation stayed high throughout. You were invested for the recovery.$t$,
   $t$Your stock allocation dropped below 80% at times. Too low an allocation costs returns during the recovery.$t$),
  ($t$Dotcom-Blase 2000$t$, 'exposure_band', DATE '2000-03-10', DATE '2001-06-29',
   $t$Du hast den Anteil der Einzelaktie nach dem Hoch begrenzt und das Klumpenrisiko klein gehalten.$t$,
   $t$Du hast zeitweise mehr als 60 % in der Einzelaktie gehalten. Eine große Position erhöht das Risiko bei einem Kursverfall stark.$t$,
   $t$You limited the share of the single stock after the peak and kept your concentration risk low.$t$,
   $t$At times you held more than 60% in the single stock. A large position greatly increases the risk when prices fall.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, 'net_buy', DATE '2021-01-04', DATE '2021-03-31',
   $t$Du hast im ersten Quartal investiert.$t$,
   $t$Im ersten Quartal hast du zu wenig investiert.$t$,
   $t$You invested in the first quarter.$t$,
   $t$You invested too little in the first quarter.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, 'net_buy', DATE '2021-04-01', DATE '2021-06-30',
   $t$Du hast im zweiten Quartal nachgelegt.$t$,
   $t$Im zweiten Quartal hast du zu wenig nachgekauft.$t$,
   $t$You added to your position in the second quarter.$t$,
   $t$You bought too little in the second quarter.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, 'net_buy', DATE '2021-07-01', DATE '2021-09-30',
   $t$Du hast im dritten Quartal nachgelegt.$t$,
   $t$Im dritten Quartal hast du zu wenig nachgekauft.$t$,
   $t$You added to your position in the third quarter.$t$,
   $t$You bought too little in the third quarter.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, 'net_buy', DATE '2021-10-01', DATE '2021-12-30',
   $t$Du hast auch im vierten Quartal weiter investiert.$t$,
   $t$Im vierten Quartal hast du zu wenig nachgekauft.$t$,
   $t$You kept investing in the fourth quarter too.$t$,
   $t$You bought too little in the fourth quarter.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, 'no_sell', DATE '2021-01-04', DATE '2021-12-30',
   $t$Du hast nicht verkauft und den Trend mitgenommen.$t$,
   $t$Du hast verkauft. Häufiges Umschichten kostet in einem Aufwärtstrend Rendite.$t$,
   $t$You did not sell and rode the trend.$t$,
   $t$You sold. Frequent reshuffling costs returns in an uptrend.$t$),
  ($t$Achterbahn-Aktie: NVIDIA 2022/23$t$, 'exposure_band', DATE '2022-01-03', DATE '2023-06-30',
   $t$Dein Anteil an der Einzelaktie blieb im Korridor von 25 bis 75 %. So bleibt das Risiko tragbar.$t$,
   $t$Dein Anteil an der Einzelaktie lag oft außerhalb von 25 bis 75 %. Sehr große oder sehr kleine Positionen verändern das Risiko stark.$t$,
   $t$Your share in the single stock stayed within the 25 to 75% range. That keeps the risk manageable.$t$,
   $t$Your share in the single stock was often outside the 25 to 75% range. Very large or very small positions change the risk considerably.$t$)
) AS v (title, kind, from_date, to_date, feedback_ok, feedback_fail, en_ok, en_fail)
WHERE ru.scenario_id = s.id AND s.title = v.title AND ru.kind = v.kind
  AND ru.from_date = v.from_date AND ru.to_date = v.to_date
  AND ru.feedback_ok = v.feedback_ok AND ru.feedback_fail = v.feedback_fail
  AND ru.translations = '{}'::jsonb;

-- events: matched by scenario title, date and the seeded German title + body
UPDATE depots.scenario_events e
SET translations = jsonb_build_object('en', jsonb_build_object('title', v.en_title, 'body', v.en_body))
FROM depots.scenarios s, (VALUES
  ($t$Finanzkrise 2008$t$, DATE '2008-09-07',
   $t$US-Regierung stellt Fannie Mae und Freddie Mac unter Aufsicht$t$,
   $t$Die beiden großen Hypothekenfinanzierer werden unter staatliche Zwangsverwaltung gestellt. Die Sorge vor einer Ausweitung der Immobilienkrise wächst.$t$,
   $t$US government places Fannie Mae and Freddie Mac under conservatorship$t$,
   $t$The two large mortgage financiers are placed under government control. Fears that the housing crisis will spread are growing.$t$),
  ($t$Finanzkrise 2008$t$, DATE '2008-09-15',
   $t$Lehman Brothers meldet Insolvenz an$t$,
   $t$Die US-Investmentbank ist pleite, ein Rettungsversuch der Regierung bleibt aus. Die Märkte reagieren mit starken Kursverlusten.$t$,
   $t$Lehman Brothers files for bankruptcy$t$,
   $t$The US investment bank is bust, and the government does not step in to rescue it. Markets react with heavy losses.$t$),
  ($t$Finanzkrise 2008$t$, DATE '2008-09-16',
   $t$US-Notenbank stützt Versicherer AIG$t$,
   $t$Die Fed stellt AIG einen Notkredit bereit, um eine weitere Kettenreaktion im Finanzsystem zu verhindern.$t$,
   $t$US Federal Reserve props up insurer AIG$t$,
   $t$The Fed gives AIG an emergency loan to prevent a further chain reaction in the financial system.$t$),
  ($t$Finanzkrise 2008$t$, DATE '2008-09-29',
   $t$US-Repräsentantenhaus lehnt Rettungspaket ab$t$,
   $t$Das geplante Bankenrettungspaket scheitert zunächst im Kongress. Die US-Börsen erleben einen der größten Tagesverluste ihrer Geschichte.$t$,
   $t$US House of Representatives rejects bailout package$t$,
   $t$The planned bank bailout initially fails in Congress. US stock markets suffer one of the largest one-day losses in their history.$t$),
  ($t$Finanzkrise 2008$t$, DATE '2008-10-03',
   $t$US-Rettungsprogramm TARP tritt in Kraft$t$,
   $t$Nach einer zweiten Abstimmung unterzeichnet der Präsident das Rettungspaket für den Finanzsektor.$t$,
   $t$US bailout program TARP takes effect$t$,
   $t$After a second vote, the President signs the rescue package for the financial sector.$t$),
  ($t$Finanzkrise 2008$t$, DATE '2008-10-08',
   $t$Notenbanken senken weltweit gemeinsam die Zinsen$t$,
   $t$Fed, EZB und weitere Zentralbanken reagieren koordiniert auf die Krise und senken die Leitzinsen.$t$,
   $t$Central banks cut interest rates together worldwide$t$,
   $t$The Fed, the ECB and other central banks respond to the crisis in a coordinated move and cut their key rates.$t$),
  ($t$Finanzkrise 2008$t$, DATE '2008-12-16',
   $t$Fed senkt Leitzins auf nahe null$t$,
   $t$Die US-Notenbank setzt den Leitzins auf 0 bis 0,25 %. Weitere Maßnahmen zur Stützung der Wirtschaft folgen.$t$,
   $t$Fed cuts key rate to near zero$t$,
   $t$The US central bank sets its key rate at 0 to 0.25%. Further measures to support the economy follow.$t$),
  ($t$Finanzkrise 2008$t$, DATE '2009-03-09',
   $t$Der S&P 500 erreicht sein Krisentief$t$,
   $t$Der Index schließt bei 676,53 Punkten auf dem tiefsten Stand der Krise. Wer hier verkauft hat, verpasste die folgende Erholung.$t$,
   $t$The S&P 500 hits its crisis low$t$,
   $t$The index closes at 676.53 points, its lowest level of the crisis. Anyone who sold here missed the recovery that followed.$t$),
  ($t$Finanzkrise 2008$t$, DATE '2009-03-18',
   $t$Fed kündigt Ankauf von Staatsanleihen an$t$,
   $t$Die US-Notenbank will in großem Umfang Anleihen kaufen, um die Zinsen zu drücken und die Wirtschaft zu stützen.$t$,
   $t$Fed announces purchases of government bonds$t$,
   $t$The US central bank plans to buy bonds on a large scale to push down interest rates and support the economy.$t$),
  ($t$Finanzkrise 2008$t$, DATE '2009-05-07',
   $t$Ergebnisse der Bankenstresstests veröffentlicht$t$,
   $t$Die US-Aufsicht legt die Ergebnisse der Stresstests großer Banken vor. Das Vertrauen in den Finanzsektor kehrt langsam zurück.$t$,
   $t$Bank stress test results published$t$,
   $t$US regulators release the results of the stress tests of major banks. Confidence in the financial sector slowly returns.$t$),
  ($t$Corona-Crash 2020$t$, DATE '2020-01-23',
   $t$China riegelt die Stadt Wuhan ab$t$,
   $t$Wegen eines neuartigen Coronavirus werden Verkehrsverbindungen der Millionenstadt gekappt. Die Börsen reagieren zunächst verhalten.$t$,
   $t$China locks down the city of Wuhan$t$,
   $t$Because of a novel coronavirus, transport links to the city of millions are cut. Stock markets initially react with restraint.$t$),
  ($t$Corona-Crash 2020$t$, DATE '2020-03-11',
   $t$WHO erklärt Corona zur Pandemie$t$,
   $t$Die Weltgesundheitsorganisation stuft die Ausbreitung des Virus offiziell als Pandemie ein. Die Börsen geben weiter nach.$t$,
   $t$WHO declares coronavirus a pandemic$t$,
   $t$The World Health Organization officially classifies the spread of the virus as a pandemic. Stock markets keep falling.$t$),
  ($t$Corona-Crash 2020$t$, DATE '2020-03-15',
   $t$Fed senkt Leitzins auf nahe null$t$,
   $t$Die US-Notenbank senkt den Leitzins auf 0 bis 0,25 % und kündigt Anleihekäufe an.$t$,
   $t$Fed cuts key rate to near zero$t$,
   $t$The US central bank cuts its key rate to 0 to 0.25% and announces bond purchases.$t$),
  ($t$Corona-Crash 2020$t$, DATE '2020-03-16',
   $t$Schwarzer Montag an den Börsen$t$,
   $t$Die Aktienmärkte brechen weltweit massiv ein. Der Dow Jones erlebt seinen größten Tagesverlust seit 1987.$t$,
   $t$Black Monday on the stock markets$t$,
   $t$Stock markets plunge worldwide. The Dow Jones suffers its biggest one-day loss since 1987.$t$),
  ($t$Corona-Crash 2020$t$, DATE '2020-03-23',
   $t$Der Markt erreicht sein Tief$t$,
   $t$Die US-Börsen schließen auf dem tiefsten Stand des Crashs. Die Fed kündigt unbegrenzte Anleihekäufe an.$t$,
   $t$The market hits its low$t$,
   $t$US stock markets close at the lowest level of the crash. The Fed announces unlimited bond purchases.$t$),
  ($t$Corona-Crash 2020$t$, DATE '2020-03-27',
   $t$US-Hilfspaket über 2 Billionen Dollar beschlossen$t$,
   $t$Der US-Präsident unterzeichnet das CARES-Gesetz mit Hilfen für Haushalte und Unternehmen.$t$,
   $t$US passes $2 trillion relief package$t$,
   $t$The US President signs the CARES Act with aid for households and businesses.$t$),
  ($t$Corona-Crash 2020$t$, DATE '2020-08-18',
   $t$S&P 500 erreicht neues Rekordhoch$t$,
   $t$Rund fünf Monate nach dem Crash übertrifft der US-Index sein Hoch vom Februar. Wer durchgehalten hat, wurde belohnt.$t$,
   $t$S&P 500 hits a new all-time high$t$,
   $t$About five months after the crash, the US index surpasses its February high. Those who held on were rewarded.$t$),
  ($t$Dotcom-Blase 2000$t$, DATE '2000-03-10',
   $t$Der NASDAQ Composite erreicht sein Rekordhoch$t$,
   $t$Der Technologieindex schließt über 5.000 Punkten. Es ist das Hoch der Dotcom-Blase.$t$,
   $t$The NASDAQ Composite hits its all-time high$t$,
   $t$The tech index closes above 5,000 points. It marks the peak of the dotcom bubble.$t$),
  ($t$Dotcom-Blase 2000$t$, DATE '2000-04-14',
   $t$NASDAQ verliert an einem Tag fast 10 %$t$,
   $t$Der Technologieindex erlebt einen der größten Tagesverluste seiner Geschichte. Die Kursverluste von Internetwerten setzen sich fort.$t$,
   $t$NASDAQ loses almost 10% in one day$t$,
   $t$The tech index suffers one of the largest one-day losses in its history. Internet stocks keep falling.$t$),
  ($t$Dotcom-Blase 2000$t$, DATE '2000-05-16',
   $t$Fed erhöht den Leitzins auf 6,5 %$t$,
   $t$Die US-Notenbank hebt den Leitzins zum sechsten Mal innerhalb eines Jahres an.$t$,
   $t$Fed raises key rate to 6.5%$t$,
   $t$The US central bank raises its key rate for the sixth time within a year.$t$),
  ($t$Dotcom-Blase 2000$t$, DATE '2001-01-03',
   $t$Überraschende Zinssenkung der Fed$t$,
   $t$Die US-Notenbank senkt den Leitzins außerplanmäßig um einen halben Prozentpunkt, um die schwächere Konjunktur zu stützen.$t$,
   $t$Surprise rate cut by the Fed$t$,
   $t$The US central bank cuts its key rate by half a percentage point outside its regular schedule to support the weakening economy.$t$),
  ($t$Dotcom-Blase 2000$t$, DATE '2001-04-18',
   $t$Fed senkt Zinsen erneut außerplanmäßig$t$,
   $t$Die Notenbank reagiert mit einer weiteren Zinssenkung um einen halben Prozentpunkt auf die Konjunkturschwäche.$t$,
   $t$Fed cuts rates again outside its schedule$t$,
   $t$The central bank responds to the economic slowdown with another cut of half a percentage point.$t$),
  ($t$Dotcom-Blase 2000$t$, DATE '2001-06-27',
   $t$Fed senkt den Leitzins auf 3,75 %$t$,
   $t$Die Zinssenkungsserie des Jahres geht weiter. Viele Internetaktien notieren weit unter ihren Höchstständen.$t$,
   $t$Fed cuts key rate to 3.75%$t$,
   $t$This year's series of rate cuts continues. Many internet stocks trade far below their highs.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, DATE '2021-03-11',
   $t$US-Konjunkturpaket über 1,9 Billionen Dollar unterzeichnet$t$,
   $t$Der American Rescue Plan stützt Haushalte und Wirtschaft. Die Erholung nach der Pandemie gewinnt an Tempo.$t$,
   $t$US signs $1.9 trillion stimulus package$t$,
   $t$The American Rescue Plan supports households and the economy. The post-pandemic recovery picks up speed.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, DATE '2021-05-12',
   $t$US-Inflationsrate steigt auf 4,2 %$t$,
   $t$Die Teuerung liegt deutlich über dem Ziel der Notenbank. Die Börsen geben kurz nach, erholen sich aber.$t$,
   $t$US inflation rises to 4.2%$t$,
   $t$Inflation is well above the central bank's target. Stock markets dip briefly but recover.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, DATE '2021-09-20',
   $t$Sorgen um Immobilienkonzern Evergrande belasten die Börsen$t$,
   $t$Die Schuldenprobleme des chinesischen Konzerns führen zu einem kurzen Kursrückgang an den Märkten.$t$,
   $t$Worries about property giant Evergrande weigh on markets$t$,
   $t$The Chinese company's debt problems lead to a brief market downturn.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, DATE '2021-11-03',
   $t$Fed kündigt Rückführung der Anleihekäufe an$t$,
   $t$Die US-Notenbank beginnt, ihre Anleihekäufe schrittweise zu reduzieren.$t$,
   $t$Fed announces tapering of bond purchases$t$,
   $t$The US central bank begins to gradually reduce its bond purchases.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, DATE '2021-11-26',
   $t$WHO stuft Omikron als besorgniserregend ein$t$,
   $t$Die neue Corona-Variante löst einen Kursrutsch aus. Ruhige Anleger bleiben bei ihrem Plan.$t$,
   $t$WHO classifies Omicron as a variant of concern$t$,
   $t$The new coronavirus variant triggers a sell-off. Calm investors stick to their plan.$t$),
  ($t$Ruhiger Bullenmarkt 2021: Sparplan-Disziplin$t$, DATE '2021-12-15',
   $t$Fed beschleunigt Rückführung der Anleihekäufe$t$,
   $t$Die Notenbank signalisiert außerdem Zinserhöhungen für 2022.$t$,
   $t$Fed speeds up tapering of bond purchases$t$,
   $t$The central bank also signals interest rate hikes for 2022.$t$),
  ($t$Achterbahn-Aktie: NVIDIA 2022/23$t$, DATE '2022-02-24',
   $t$Russland greift die Ukraine an$t$,
   $t$Der Kriegsbeginn belastet die Börsen weltweit, Energiepreise steigen stark.$t$,
   $t$Russia invades Ukraine$t$,
   $t$The start of the war weighs on stock markets worldwide, and energy prices rise sharply.$t$),
  ($t$Achterbahn-Aktie: NVIDIA 2022/23$t$, DATE '2022-03-16',
   $t$Fed erhöht erstmals seit 2018 den Leitzins$t$,
   $t$Die US-Notenbank hebt den Leitzins um 0,25 Prozentpunkte an. Wachstumsaktien stehen unter Druck.$t$,
   $t$Fed raises key rate for the first time since 2018$t$,
   $t$The US central bank raises its key rate by 0.25 percentage points. Growth stocks come under pressure.$t$),
  ($t$Achterbahn-Aktie: NVIDIA 2022/23$t$, DATE '2022-06-15',
   $t$Fed erhöht den Leitzins um 0,75 Prozentpunkte$t$,
   $t$Es ist die größte Zinserhöhung seit 1994. Die Börsen geben weiter nach.$t$,
   $t$Fed raises key rate by 0.75 percentage points$t$,
   $t$It is the largest rate hike since 1994. Stock markets keep falling.$t$),
  ($t$Achterbahn-Aktie: NVIDIA 2022/23$t$, DATE '2022-11-30',
   $t$OpenAI veröffentlicht ChatGPT$t$,
   $t$Der KI-Chatbot erreicht schnell viele Nutzer und lenkt die Aufmerksamkeit auf die Nachfrage nach Rechenleistung.$t$,
   $t$OpenAI releases ChatGPT$t$,
   $t$The AI chatbot quickly gains many users and draws attention to the demand for computing power.$t$),
  ($t$Achterbahn-Aktie: NVIDIA 2022/23$t$, DATE '2023-05-24',
   $t$NVIDIA hebt die Umsatzprognose deutlich an$t$,
   $t$Mit den Quartalszahlen verweist das Unternehmen auf hohe Nachfrage nach KI-Chips. Die Aktie springt am Folgetag stark.$t$,
   $t$NVIDIA raises its revenue forecast significantly$t$,
   $t$With its quarterly results, the company points to strong demand for AI chips. The stock jumps sharply the following day.$t$)
) AS v (scenario_title, event_date, title, body, en_title, en_body)
WHERE e.scenario_id = s.id AND s.title = v.scenario_title AND e.event_date = v.event_date
  AND e.title = v.title AND e.body = v.body
  AND e.translations = '{}'::jsonb;

COMMIT;
