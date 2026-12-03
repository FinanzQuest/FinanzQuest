import { notFound } from "next/navigation"
import { getServerClient } from "@/lib/auth"
import { hasSpecialRoles } from "@/lib/db"
import type {
	ScenarioAdminRow,
	ScenarioEventRow,
	ScenarioRuleRow,
} from "../../../scenarios/_lib/scenario_types"

// translations is optional: save_scenario keeps the stored value when absent
type OptionalTranslations = { translations?: ScenarioAdminRow["translations"] }
export type ScenarioWrite = Omit<
	ScenarioAdminRow,
	| "id"
	| "status"
	| "published_at"
	| "created_by"
	| "updated_at"
	| "translations"
> &
	OptionalTranslations
export type RuleWrite = Omit<
	ScenarioRuleRow,
	"id" | "scenario_id" | "translations"
> &
	OptionalTranslations
export type EventWrite = Pick<
	ScenarioEventRow,
	"event_date" | "title" | "body" | "source_url" | "kind"
> &
	OptionalTranslations

/** Server-side admin gate (teachers are not enough); 404 for everyone else. */
export async function requireAdmin() {
	const client = await getServerClient()
	const { hasPermission } = await hasSpecialRoles(["admin"], client)
	if (hasPermission !== true) notFound()
	return client.schema("depots")
}

/** Number of runs per scenario id (all scenarios). */
export async function getRunCounts(
	db: Awaited<ReturnType<typeof requireAdmin>>
) {
	const counts = await db.rpc("scenario_run_counts")
	return new Map<number, number>(
		(counts.data ?? []).map(c => [c.scenario_id, Number(c.runs)])
	)
}
