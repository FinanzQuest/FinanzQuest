import { notFound } from "next/navigation"
import { getServerClient } from "@/lib/auth"
import { hasSpecialRoles } from "@/lib/db"
import type {
	RuleKind,
	ScenarioAdminRow,
	ScenarioEventRow,
	ScenarioRuleRow,
} from "../../../scenarios/_lib/scenario_types"

export type ScenarioWrite = Omit<
	ScenarioAdminRow,
	"id" | "status" | "published_at" | "created_by" | "updated_at"
>
export type RuleWrite = Omit<ScenarioRuleRow, "id" | "scenario_id">
export type EventWrite = Pick<
	ScenarioEventRow,
	"event_date" | "title" | "body" | "source_url" | "kind"
>

/** Server-side admin gate (teachers are not enough); 404 for everyone else. */
export async function requireAdmin() {
	const client = await getServerClient()
	const { hasPermission } = await hasSpecialRoles(["admin"], client)
	if (hasPermission !== true) notFound()
	return client.schema("depots")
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
