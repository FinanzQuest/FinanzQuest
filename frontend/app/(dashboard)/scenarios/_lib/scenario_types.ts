// Narrowed row types on top of the generated depots tables, plus typed
// payloads of the jsonb-returning RPCs (the generated types only say Json).
import type { Database, Json } from "@/database/types"

type Depots = Database["depots"]["Tables"]

export type ScenarioStatus = "draft" | "published" | "archived"
export type RuleKind = "exposure_band" | "net_buy" | "no_sell"

export type ScenarioAdminRow = Omit<Depots["scenarios"]["Row"], "status"> & {
	status: ScenarioStatus
}
export type ScenarioRow = Omit<
	ScenarioAdminRow,
	"status" | "published_at" | "start_exposure" | "created_by" | "updated_at"
>
export type ScenarioRunRow = Omit<Depots["scenario_runs"]["Row"], "status"> & {
	status: "running" | "finished" | "abandoned"
}
export type ScenarioRewardRow = Omit<
	Depots["scenario_rewards"]["Row"],
	"kind"
> & { kind: "base" | "bonus" }
export type ScenarioEventRow = Depots["scenario_events"]["Row"]
export type ScenarioEvent = Omit<ScenarioEventRow, "scenario_id">
export type ScenarioRuleRow = Omit<Depots["scenario_rules"]["Row"], "kind"> & {
	kind: RuleKind
}

export interface ScenarioDay {
	day_index: number
	tstamp: string
	close: number
}

export interface ScenarioTrade {
	id: number
	day_index: number
	side: "buy" | "sell"
	units: number
	price: number
	created_at: string
}

export interface ScenarioRunState {
	id: number
	scenario_id: number
	status: "running" | "finished" | "abandoned"
	paused: boolean
	day_index: number
	last_day_index: number
	seconds_per_day: number
	next_day_in: number | null
	virtual_cash: number
	units: number
	close: number
	portfolio_value: number
	started_at: string
	finished_at: string | null
	final_value: number | null
}

export interface ScenarioState {
	run: ScenarioRunState
	days: ScenarioDay[]
	trades: ScenarioTrade[]
	events: ScenarioEvent[]
}

export interface ScenarioFinish {
	final_value: number
	return: number
	strategy_score: number
	earned: { kind: "base" | "bonus"; amount: number }[]
	paid_amount: number
	pending_amount: number
}

export interface ScenarioRuleFeedback {
	rule_id: number
	kind: "exposure_band" | "net_buy" | "no_sell"
	from_date: string
	to_date: string
	weight: number
	compliance: number
	passed: boolean
	feedback: string
	/** {"en": {"feedback"}}: translation of the feedback chosen by `passed` */
	translations: Json
}

export interface ScenarioResult {
	run_id: number
	scenario_id: number
	start_cash: number
	final_value: number
	return: number
	benchmark_final_value: number
	benchmark_return: number
	strategy_score: number
	rules: ScenarioRuleFeedback[]
	series: {
		day_index: number
		tstamp: string
		close: number
		value: number
		benchmark: number
	}[]
	rewards: {
		kind: "base" | "bonus"
		virtual_amount: number
		run_id: number
		depot_id: number | null
		paid_at: string | null
	}[]
}
