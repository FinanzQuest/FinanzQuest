// Hand-typed view of the depots scenario objects until database/types.ts is
// regenerated (needs local DB + .env, see gen_types.nu).
import type { Client } from "@/database/custom_types"

export interface ScenarioRow {
	id: number
	title: string
	summary: string
	description_md: string
	asset_id: number
	start_date: string
	end_date: string
	seconds_per_day: number
	virtual_start_cash: number
	min_return: number
	min_bonus_score: number
	reward_virtual_cash: number
	bonus_virtual_cash: number
}

export interface ScenarioRunRow {
	id: number
	scenario_id: number
	status: "running" | "finished" | "abandoned"
	/** NULL while running and for a run finished lazily but not yet scored */
	strategy_score: number | null
}

export interface ScenarioRewardRow {
	scenario_id: number
	kind: "base" | "bonus"
	virtual_amount: number
	paid_at: string | null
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

export interface ScenarioEvent {
	id: number
	event_date: string
	title: string
	body: string
	source_url: string | null
	kind: string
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

// Admin editor rows
export type ScenarioStatus = "draft" | "published" | "archived"
export type RuleKind = "exposure_band" | "net_buy" | "no_sell"

export interface ScenarioAdminRow extends ScenarioRow {
	start_exposure: number
	status: ScenarioStatus
	published_at: string | null
}

export interface ScenarioRuleRow {
	id: number
	scenario_id: number
	kind: RuleKind
	from_date: string
	to_date: string
	min_value: number | null
	max_value: number | null
	weight: number
	feedback_ok: string
	feedback_fail: string
}

export interface ScenarioEventRow extends ScenarioEvent {
	scenario_id: number
}

interface Result<T> {
	data: T | null
	error: { code?: string; message: string } | null
}
interface Query<T> extends PromiseLike<Result<T>> {
	eq(col: string, v: string | number): Query<T>
	in(col: string, v: string[]): Query<T>
	is(col: string, v: null): Query<T>
	limit(n: number): Query<T>
	order(col: string, o?: { ascending: boolean }): Query<T>
	maybeSingle(): PromiseLike<Result<T extends (infer U)[] ? U : T>>
}

export interface ScenarioClient {
	from(table: "scenarios"): { select(c: string): Query<ScenarioRow[]> }
	from(table: "scenario_runs"): { select(c: string): Query<ScenarioRunRow[]> }
	from(table: "scenario_rewards"): {
		select(c: string): Query<ScenarioRewardRow[]>
	}
	rpc(
		fn: "start_scenario_run",
		a: { p_scenario_id: number }
	): PromiseLike<Result<number>>
	rpc(
		fn: "get_scenario_state",
		a: { p_run_id: number; p_after_index: number | null }
	): PromiseLike<Result<ScenarioState>>
	rpc(
		fn: "set_scenario_paused",
		a: { p_run_id: number; p_paused: boolean }
	): PromiseLike<Result<null>>
	rpc(
		fn: "trade_scenario",
		a: {
			p_run_id: number
			p_side: "buy" | "sell"
			p_virtual_amount: number | null
			p_units: number | null
		}
	): PromiseLike<Result<unknown>>
	rpc(
		fn: "abandon_scenario_run",
		a: { p_run_id: number }
	): PromiseLike<Result<null>>
	rpc(
		fn: "finish_scenario_run",
		a: { p_run_id: number; p_depot_id: number | null }
	): PromiseLike<Result<ScenarioFinish>>
	rpc(
		fn: "get_scenario_result",
		a: { p_run_id: number }
	): PromiseLike<Result<ScenarioResult>>
}

export function scenarioClient(client: Client): ScenarioClient {
	return client.schema("depots") as unknown as ScenarioClient
}
