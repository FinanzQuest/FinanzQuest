// Display helpers for the asset details (locale-aware number formats and
// name lookups). Labels live in messages/<locale>/asset.json.

import { defaultLocale, type Locale } from "@/i18n/locales"
import deAsset from "@/messages/de/asset.json"

const intlTags: Record<Locale, string> = { de: "de-DE", en: "en-GB" }

function createFormats(locale: Locale) {
	const tag = intlTags[locale]
	return {
		percent: new Intl.NumberFormat(tag, {
			style: "percent",
			minimumFractionDigits: 1,
			maximumFractionDigits: 1,
		}),
		percentPrecise: new Intl.NumberFormat(tag, {
			style: "percent",
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		}),
		signedPercent: new Intl.NumberFormat(tag, {
			style: "percent",
			minimumFractionDigits: 1,
			maximumFractionDigits: 1,
			signDisplay: "exceptZero",
		}),
		decimal: new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }),
		decimal2: new Intl.NumberFormat(tag, {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		}),
		integer: new Intl.NumberFormat(tag, { maximumFractionDigits: 0 }),
		date: new Intl.DateTimeFormat(tag, {
			day: "numeric",
			month: "long",
			year: "numeric",
			timeZone: "UTC",
		}),
		regionNames: new Intl.DisplayNames(locale, { type: "region" }),
	}
}

const formatsByLocale = new Map<Locale, ReturnType<typeof createFormats>>()
function formats(locale: Locale) {
	let f = formatsByLocale.get(locale)
	if (!f) {
		f = createFormats(locale)
		formatsByLocale.set(locale, f)
	}
	return f
}

type Num = number | null | undefined
const ok = (v: Num): v is number => v != null && Number.isFinite(v)

/** 0.071 -> "7,1 %" */
export const fmtPercent = (v: Num, locale: Locale = defaultLocale) =>
	ok(v) ? formats(locale).percent.format(v) : null
/** TER: 0.0007 -> "0,07 %" */
export const fmtPercentPrecise = (v: Num, locale: Locale = defaultLocale) =>
	ok(v) ? formats(locale).percentPrecise.format(v) : null
/** 0.071 -> "+7,1 %" */
export const fmtSignedPercent = (v: Num, locale: Locale = defaultLocale) =>
	ok(v) ? formats(locale).signedPercent.format(v) : null
export const fmtDecimal = (v: Num, locale: Locale = defaultLocale) =>
	ok(v) ? formats(locale).decimal.format(v) : null
export const fmtDecimal2 = (v: Num, locale: Locale = defaultLocale) =>
	ok(v) ? formats(locale).decimal2.format(v) : null
export const fmtInteger = (v: Num, locale: Locale = defaultLocale) =>
	ok(v) ? formats(locale).integer.format(v) : null

/** "2009-09-25" -> "25. September 2009" */
export function fmtDate(
	iso: string | null | undefined,
	locale: Locale = defaultLocale
) {
	if (!iso) return null
	const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`)
	return Number.isNaN(d.getTime()) ? null : formats(locale).date.format(d)
}

/**
 * "US" -> "Vereinigte Staaten" / "United States" (Intl.DisplayNames);
 * "ZZ" -> `other` (default: the German "Sonstige"; pass t("countries.other")).
 */
export function countryName(
	code: string | null | undefined,
	locale: Locale = defaultLocale,
	other: string = deAsset.countries.other
) {
	if (!code) return null
	if (code === "ZZ") return other
	try {
		return formats(locale).regionNames.of(code) ?? code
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
 * Pass `t` (`useTranslations("asset")` / `getTranslations("asset")`) for the
 * active locale; without it the German names are used.
 */
export function sectorName(
	sector: string | null | undefined,
	t?: (key: `sectors.${SectorKey}`) => string
) {
	if (!sector) return null
	const key = sectorKey(sector)
	if (!key) return sector
	return t ? t(`sectors.${key}`) : deAsset.sectors[key]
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
