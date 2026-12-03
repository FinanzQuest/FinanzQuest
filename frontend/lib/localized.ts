import type { Json } from "@/database/types"

// Rows with DB-side translations (depots.scenarios, scenario_rules,
// scenario_events, rule feedback of get_scenario_result): the German text
// columns are the source, `translations` holds {"en": {<field>: text}}.
type Translatable = { translations?: Json | null }

/**
 * Text of `field` in `locale`, falling back to the German column when the
 * locale is German or has no non-empty translation for that field.
 */
export function localized<T extends Translatable, K extends keyof T & string>(
	row: T,
	field: K,
	locale: string
): T[K] {
	if (locale === "de") return row[field]
	const tr = row.translations
	if (!tr || typeof tr !== "object" || Array.isArray(tr)) return row[field]
	const byLocale = tr[locale]
	if (!byLocale || typeof byLocale !== "object" || Array.isArray(byLocale))
		return row[field]
	const text = byLocale[field]
	return typeof text === "string" && text !== "" ? (text as T[K]) : row[field]
}
