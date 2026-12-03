"use client"

import { useLocale } from "next-intl"
import type { Locale } from "@/i18n/locales"
import { type Formatters, getFormatters } from "@/lib/util"

/** Client hook: display formatters for the active locale. */
export function useFormatters(): Formatters {
	return getFormatters(useLocale() as Locale)
}
