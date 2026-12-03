# Scenarios (Szenarien)

Status: implemented on branch `feat/scenarios`.

## Goal

A scenario is a historical window of one asset (e.g. 2008) that students replay
at accelerated speed in a sandbox with virtual money. Afterwards they see the
result against a buy-and-hold benchmark, get per-rule strategy feedback and can
earn virtual cash for their main depot. The sandbox never touches real depots.

## Data model (`dbinit/03-tables/depots/scenario*.sql`)

| Table | Content |
|---|---|
| `scenarios` | Catalog: asset, `start_date`/`end_date`, `seconds_per_day` (>= 0.25), `virtual_start_cash`, `start_exposure`, `min_return`, `min_bonus_score` (default 0.8), `reward_virtual_cash`, `bonus_virtual_cash`, `status` draft -> published -> archived |
| `scenario_rules` | Strategy rules (see below), weight, `feedback_ok` / `feedback_fail` |
| `scenario_events` | News/context events shown once `event_date` is reached |
| `scenario_days` | Price snapshot, one row per trading day (`day_index` 0..n-1, `close`) |
| `scenario_runs` | One play-through per user: own cash/units, clock fields, `strategy_score` |
| `scenario_trades` | Trades of a run (fill at the close of the current day) |
| `scenario_rewards` | Earned rewards, PK (user, scenario, kind) |

`scenarios`, `scenario_rules` and `scenario_events` have `translations jsonb`
(`{"en": {<text field>: ...}}`, CHECK: object with only the key `en`); the
German columns are the source and the fallback (`frontend/lib/localized.ts`).
`save_scenario` keeps stored translations when the input omits them;
`get_scenario_state` events and `get_scenario_result` rules carry them
(rules: `{"en": {"feedback"}}` matching `passed`). Editable after publish.

At most one `running` run per user and scenario (partial unique index).
Clients only read their own rows; all writes go through SECURITY DEFINER
functions.

## Server-side replay clock

The client never reports the day. `depots.scenario_run_day(run, at)` derives it:
`LEAST(last_day, floor((elapsed_seconds + now - resumed_at) / seconds_per_day))`.
`resumed_at IS NULL` means paused: the clock is frozen at `elapsed_seconds`.
`seconds_per_day` is snapshotted into the run at start.

- Pause adds the time since `resumed_at` to `elapsed_seconds`; resume sets
  `resumed_at`. Repeating the current state is a no-op. Pausing at or past the
  last day is refused.
- Trades are allowed while paused (they fill at the current day's close) and
  refused once the clock reached the last day or the run is not `running`.
- A run at its end is set to `finished` lazily (`get_scenario_state` or
  `finish_scenario_run`).

## Publishing and guards

`publish_scenario` (admin only) requires at least 20 price rows in the range and
all rules inside the range, then copies the daily closes from `api.asset_prices`
into `scenario_days` and sets `published`. Later price corrections therefore
cannot change a published scenario.

`scenarios_guard` (trigger) freezes the mechanics of non-drafts (asset, dates,
speed, cash, exposure, `min_return`, `min_bonus_score`); only texts and reward
amounts stay editable. Status moves draft -> published, draft/published ->
archived, and archived -> draft (restore; only while the scenario has no
runs, `published_at` is cleared). `scenario_rules_guard` does the same for
rules (only feedback texts editable). Error code 55000.

Deleting: platform admins (RLS) may delete a scenario in any status. Rules,
events, days, runs, trades and rewards cascade (pending rewards are lost;
paid rewards stay in the depots as their `movement` transactions).

## Rules and scoring (`evaluate_scenario_run`)

| Kind | Compliance (0..1) |
|---|---|
| `exposure_band` | share of window days whose EOD exposure `units*close/value` is in `[min_value, max_value]` (no day in window: 1) |
| `net_buy` | 1 if net buy value in the window (buys - sells, incl. the day-0 `start_exposure` buy) >= `min_value` x portfolio value before the window |
| `no_sell` | 1 if there is no sell in the window |

A rule counts as passed (shows `feedback_ok`) at compliance >= 0.8.
`strategy_score = sum(weight * compliance) / sum(weight)`, 0 without rules.
The benchmark is `virtual_start_cash` fully invested at the day-0 close.

## Rewards (`record_scenario_finish`)

- `base` if return >= `min_return` (`reward_virtual_cash`), `bonus` if
  `strategy_score >= min_bonus_score` (`bonus_virtual_cash`).
- Paid at most once per user, scenario and kind (PK + `ON CONFLICT DO NOTHING`),
  independent of how often the scenario is replayed.
- With a depot id, all pending rewards of the user are credited as one
  `movement` transaction each. Without a depot they stay pending
  (`paid_at` NULL) and are paid by a later `finish_scenario_run` call (a
  finished run may be finished again).
- Virtual money only.

## RPCs (schema `depots`)

- `start_scenario_run(scenario_id)` - start or return the running run; max 20 starts/day.
- `set_scenario_paused(run_id, paused)` - pause/resume the clock.
- `trade_scenario(run_id, side, virtual_amount, units)` - buy by amount, sell by units, NULL = all.
- `get_scenario_state(run_id, after_index)` - polled by the player: run, days up to today, trades, events up to today.
- `finish_scenario_run(run_id, depot_id)` - score the run, earn and pay rewards.
- `get_scenario_result(run_id)` - evaluation, series, rule feedback, rewards of a finished run.
- `abandon_scenario_run(run_id)` - give up a running run.
- `save_scenario(scenario, rules, events)` - admin: save draft/texts, replace rules and events in one transaction.
- `publish_scenario(scenario_id)` - admin: validate, snapshot, publish.

Internal helpers without client EXECUTE: `scenario_run_day`, `evaluate_scenario_run`,
`read_scenario_state`, `read_scenario_result`, `record_scenario_*`.

## Default scenarios (seed)

`dbinit/seed/scenarios.sql` (last in `manifest.txt`, after `tutorial_catalog.sql`)
creates five scenarios with rules and events, keyed on the title (existing ones
are never touched). It publishes a scenario by snapshotting `scenario_days`
(same logic as `publish_scenario`, which is admin-only) only if
`api.asset_prices` covers the window; otherwise it stays a draft with a NOTICE,
and re-running the file after the updater/backfill publishes it. Missing assets
are skipped.

| Scenario | Asset | Window | Needs |
|---|---|---|---|
| Finanzkrise 2008 | IVV | 2008-06 .. 2009-06 | backfill |
| Corona-Crash 2020 | EUNL.DE | 2020-01 .. 2020-09 | - |
| Dotcom-Blase 2000 | AMZN | 1999-10 .. 2001-06 | backfill |
| Ruhiger Bullenmarkt 2021 (Sparplan) | SXR8.DE | 2021 | - |
| Achterbahn-Aktie NVIDIA 2022/23 | NVDA | 2022-01 .. 2023-06 | - |

The price history starts 2020-01 (stocks 2020-07), hence 2021 instead of
2017/2019. Before relying on the backfilled ones, tune `min_return` against the
real course.

## Frontend

- `frontend/app/(dashboard)/scenarios` - catalog, `[id]` detail, `[id]/run` player
  (`_components/`: replay chart, trade panel, result screen).
- `frontend/app/(dashboard)/admin/scenarios` - list and `[id]` editor (form, rules, events).
- The RPC types are hand-written in `scenarios/_lib/db_types.ts` until
  `gen_types` is run against a DB that has the schema; then switch to
  `database/types.ts` and delete the file.

## History before 2020

`api.asset_prices` mostly starts around 2020. For older scenarios backfill with
(branch `feat/updater-backfill`):

`updater --mode backfill --asset-id N --from 2007-01-01 --to 2019-12-31`

It fetches Yahoo daily bars and inserts with `ON CONFLICT DO NOTHING`. Seam:
the regular daily run requests Alpaca bars in EUR with adjustment `all`; Yahoo
bars come in the listing currency with Yahoo's own adjustment. The backfill
warns for assets not sourced from Yahoo. Check that backfilled closes join the
existing series without a jump before publishing a scenario that spans 2019/2020.

## Known limitations

- Prices are public in `api.asset_prices`; hiding future days in the player is
  cosmetic, a student can read the full course via the API.
- Drafts cannot be test-run (no days snapshot yet); publish first, then archive
  if the setup is wrong.
- `description_md` is stored as Markdown but the frontend has no Markdown
  renderer, so it is shown as plain text.
