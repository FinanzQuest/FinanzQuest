// Name lookups for the asset details. Number/date formats live in
// getFormatters (lib/util.ts); labels in messages/<locale>/asset.json.

import type { Locale } from "@/i18n/locales"

const regionNamesByLocale = new Map<Locale, Intl.DisplayNames>()
function regionNames(locale: Locale) {
	let names = regionNamesByLocale.get(locale)
	if (!names) {
		names = new Intl.DisplayNames(locale, { type: "region" })
		regionNamesByLocale.set(locale, names)
	}
	return names
}

/**
 * "US" -> "Vereinigte Staaten" / "United States" (Intl.DisplayNames);
 * "ZZ" -> `other` (pass t("countries.other")).
 */
export function countryName(
	code: string | null | undefined,
	locale: Locale,
	other: string
) {
	if (!code) return null
	if (code === "ZZ") return other
	try {
		return regionNames(locale).of(code) ?? code
	} catch {
		return code
	}
}

/** Sector names of iShares (GICS), Vanguard (ICB) and Yahoo -> message key. */
const SECTORS = {
	"information technology": "informationTechnology",
	technology: "technology",
	financials: "financials",
	"financial services": "financials",
	"health care": "healthCare",
	healthcare: "healthCare",
	"consumer discretionary": "consumerDiscretionary",
	"consumer cyclical": "consumerDiscretionary",
	"consumer staples": "consumerStaples",
	"consumer defensive": "consumerStaples",
	industrials: "industrials",
	"communication services": "communication",
	communication: "communication",
	telecommunications: "telecommunications",
	energy: "energy",
	materials: "materials",
	"basic materials": "materials",
	utilities: "utilities",
	"real estate": "realEstate",
	treasury: "treasury",
	"cash and/or derivatives": "cashDerivatives",
} as const

export type SectorKey = (typeof SECTORS)[keyof typeof SECTORS]

/** Message key (`asset.sectors.<key>`) of a provider's sector name, or null. */
export function sectorKey(sector: string | null | undefined): SectorKey | null {
	if (!sector) return null
	return (
		(SECTORS as Record<string, SectorKey | undefined>)[
			sector.trim().toLowerCase()
		] ?? null
	)
}

/**
 * Translated sector name; unknown sectors stay as the provider wrote them.
 * `t` is `useTranslations("asset")` / `getTranslations("asset")`.
 */
export function sectorName(
	sector: string | null | undefined,
	t: (key: `sectors.${SectorKey}`) => string
) {
	if (!sector) return null
	const key = sectorKey(sector)
	if (!key) return sector
	return t(`sectors.${key}`)
}

export const REPLICATION_KEYS = [
	"full",
	"sampling",
	"physical",
	"synthetic",
] as const
export const DISTRIBUTION_KEYS = ["accumulating", "distributing"] as const
export const PROVIDER_KEYS = ["ishares", "vanguard", "yahoo"] as const

/** `value` if it is one of `keys` (a message-key suffix), else null. */
export function knownKey<K extends string>(
	keys: readonly K[],
	value: string
): K | null {
	return keys.find(k => k === value) ?? null
}

/** Short words that are words, not abbreviations, in holdings names. */
const SHORT_WORDS = new Set([
	"inc",
	"co",
	"ltd",
	"plc",
	"of",
	"the",
	"and",
	"oil",
	"gas",
	"air",
	"new",
	"bio",
	"net",
	"one",
	"day",
	"cap",
	"ord",
	"pro",
])

/**
 * Holdings files write names in capitals ("AMAZON.COM INC"): shown as
 * "Amazon.com Inc". Short tokens stay capitals (abbreviations: "SAP",
 * "LVMH", "NV"), as does a name of a single word. Names with lower case
 * letters are left as they are.
 */
export function holdingName(name: string) {
	if (name !== name.toUpperCase()) return name
	const words = name.split(/(\s+)/)
	// one short word is an abbreviation (SAP, LVMH); a long one a name (APPLE)
	if (words.length === 1 && name.replace(/[^\p{L}]/gu, "").length <= 4)
		return name
	return words
		.map(word => {
			const letters = word.replace(/[^\p{L}]/gu, "")
			if (letters.length <= 3 && !SHORT_WORDS.has(letters.toLowerCase()))
				return word
			return word
				.toLowerCase()
				.replace(
					/(^|[-/(&])(\p{L})/gu,
					(_, sep: string, ch: string) => sep + ch.toUpperCase()
				)
		})
		.join("")
}
