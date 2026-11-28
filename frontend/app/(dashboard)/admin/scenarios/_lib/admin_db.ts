import { notFound } from "next/navigation"
import type { Client } from "@/database/custom_types"
import { getServerClient } from "@/lib/auth"
import { hasSpecialRoles } from "@/lib/db"
import type {
	RuleKind,
	ScenarioAdminRow,
	ScenarioEventRow,
	ScenarioRuleRow,
} from "../../../scenarios/_lib/db_types"

// Loose PostgREST builder typing for the hand-typed depots scenario tables
// (see scenarios/_lib/db_types.ts), incl. writes.
interface Result<T> {
	data: T | null
	error: { code?: string; message: string } | null
}
interface Query<T> extends PromiseLike<Result<T>> {
	eq(col: string, v: string | number): Query<T>
	order(col: string, o?: { ascending: boolean }): Query<T>
	select(cols?: string): Query<T>
	single(): PromiseLike<Result<T extends (infer U)[] ? U : T>>
	maybeSingle(): PromiseLike<Result<T extends (infer U)[] ? U : T>>
}
interface Table<Row, Ins> {
	select(cols: string): Query<Row[]>
	insert(v: Ins | Ins[]): Query<Row[]>
	update(v: Partial<Ins>): Query<Row[]>
	delete(): Query<Row[]>
}

export type ScenarioWrite = Omit<
	ScenarioAdminRow,
	"id" | "status" | "published_at"
>
export type RuleWrite = Omit<ScenarioRuleRow, "id" | "scenario_id">
export type EventWrite = Pick<
	ScenarioEventRow,
	"event_date" | "title" | "body" | "source_url"
>

export interface AdminDb {
	from(table: "scenarios"): Table<ScenarioAdminRow, Partial<ScenarioAdminRow>>
	from(
		table: "scenario_rules"
	): Table<ScenarioRuleRow, Partial<ScenarioRuleRow>>
	from(
		table: "scenario_events"
	): Table<ScenarioEventRow, Partial<ScenarioEventRow>>
	/** admins read all runs (RLS) - only used for counts */
	from(
		table: "scenario_runs"
	): Table<{ scenario_id: number }, { scenario_id: number }>
	rpc(
		fn: "save_scenario",
		a: { p_scenario: object; p_rules: object[]; p_events: object[] }
	): PromiseLike<Result<number>>
	rpc(
		fn: "publish_scenario",
		a: { p_scenario_id: number }
	): PromiseLike<Result<number>>
}

export function adminDb(client: Client): AdminDb {
	return client.schema("depots") as unknown as AdminDb
}

/** Server-side admin gate (teachers are not enough); 404 for everyone else. */
export async function requireAdmin(): Promise<AdminDb> {
	const client = await getServerClient()
	const { hasPermission } = await hasSpecialRoles(["admin"], client)
	if (hasPermission !== true) notFound()
	return adminDb(client)
}

export const RULE_KINDS: { value: RuleKind; label: string; hint: string }[] = [
	{
		value: "exposure_band",
		label: "Investitionsquote",
		hint: "Anteil der Tage, an denen die Aktienquote im Band liegt",
	},
	{
		value: "net_buy",
		label: "Nachkaufen",
		hint: "Netto-Käufe im Zeitraum mindestens X % des Depotwerts zu Beginn",
	},
	{
		value: "no_sell",
		label: "Nicht verkaufen",
		hint: "Im Zeitraum darf nichts verkauft werden",
	},
]

export const STATUS_LABEL = {
	draft: "Entwurf",
	published: "Veröffentlicht",
	archived: "Archiviert",
} as const
