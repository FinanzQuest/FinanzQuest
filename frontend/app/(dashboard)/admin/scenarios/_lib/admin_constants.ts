/** Client-safe constants for the scenario admin UI (no server imports here). */
import type { RuleKind } from "../../../scenarios/_lib/scenario_types"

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

export type ScenarioAction = "publish" | "archive" | "unarchive" | "delete"

/** Confirm-dialog copy for the lifecycle actions; delete text depends on runs. */
export const SCENARIO_CONFIRM: Record<
	ScenarioAction,
	{ title: string; description: (runs: number) => string; confirm: string }
> = {
	publish: {
		title: "Szenario veröffentlichen?",
		description: () => "Danach sind Kurse, Zeitraum und Regeln fest.",
		confirm: "Veröffentlichen",
	},
	archive: {
		title: "Szenario archivieren?",
		description: () => "Es verschwindet aus dem Katalog.",
		confirm: "Archivieren",
	},
	unarchive: {
		title: "Als Entwurf wiederherstellen?",
		description: () =>
			"Das Szenario wird wieder ein Entwurf und ist bearbeitbar.",
		confirm: "Wiederherstellen",
	},
	delete: {
		title: "Szenario löschen?",
		description: runs =>
			runs > 0
				? `Das Szenario wird endgültig gelöscht. ${runs} ${runs === 1 ? "Durchlauf wird" : "Durchläufe werden"} ebenfalls gelöscht.`
				: "Das Szenario wird endgültig gelöscht.",
		confirm: "Löschen",
	},
}
