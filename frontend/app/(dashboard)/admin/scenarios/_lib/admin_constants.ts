/** Client-safe constants for the scenario admin UI (no server imports here). */
import type { Json } from "@/database/types"
import type {
	RuleKind,
	ScenarioStatus,
} from "../../../scenarios/_lib/scenario_types"

/** Labels and hints live in messages `scenarios.admin.ruleKinds.<kind>`. */
export const RULE_KINDS: RuleKind[] = ["exposure_band", "net_buy", "no_sell"]

/** Labels live in messages `scenarios.admin.status.<status>`. */
export const STATUSES: ScenarioStatus[] = ["draft", "published", "archived"]

export type ScenarioAction = "publish" | "archive" | "unarchive" | "delete"

/** English text of `field` from a `translations` column ("" when absent). */
export function enText(translations: Json | undefined, field: string): string {
	if (
		!translations ||
		typeof translations !== "object" ||
		Array.isArray(translations)
	)
		return ""
	const en = translations.en
	if (!en || typeof en !== "object" || Array.isArray(en)) return ""
	const text = en[field]
	return typeof text === "string" ? text : ""
}

/** `{"en": {...}}` payload for save_scenario; empty fields are left out. */
export function enPayload(fields: Record<string, string>): {
	en: Record<string, string>
} {
	const en: Record<string, string> = {}
	for (const [k, v] of Object.entries(fields)) {
		if (v.trim() !== "") en[k] = v
	}
	return { en }
}
