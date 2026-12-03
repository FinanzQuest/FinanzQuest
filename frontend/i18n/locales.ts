/** Supported UI locales; German is the default and the fallback. */
export const locales = ["de", "en"] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = "de"

/** Cookie holding the active locale (read by i18n/request.ts, synced by the proxy). */
export const LOCALE_COOKIE = "NEXT_LOCALE"
export const LOCALE_COOKIE_OPTIONS = {
	path: "/",
	sameSite: "lax",
	maxAge: 365 * 24 * 3600,
} as const

export function isLocale(value: unknown): value is Locale {
	return (
		typeof value === "string" && (locales as readonly string[]).includes(value)
	)
}

/** First supported locale in an Accept-Language header, or null. */
export function localeFromAcceptLanguage(header: string | null): Locale | null {
	if (!header) return null
	const ranked = header
		.split(",")
		.map(part => {
			const [tag, ...params] = part.trim().split(";")
			const q = params.find(p => p.trim().startsWith("q="))
			return { tag: tag.toLowerCase(), q: q ? Number(q.trim().slice(2)) : 1 }
		})
		.filter(entry => entry.tag && !Number.isNaN(entry.q) && entry.q > 0)
		.sort((a, b) => b.q - a.q)
	for (const { tag } of ranked) {
		const base = tag.split("-")[0]
		if (isLocale(base)) return base
	}
	return null
}
