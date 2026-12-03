import { getLocale } from "next-intl/server"
import type { Locale } from "@/i18n/locales"
import { type Formatters, getFormatters } from "@/lib/util"

/** Server-only (Server Components / actions): formatters for the request locale. */
export async function getServerFormatters(): Promise<Formatters> {
	return getFormatters((await getLocale()) as Locale)
}
