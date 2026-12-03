import { cookies, headers } from "next/headers"
import { getRequestConfig } from "next-intl/server"
import {
	defaultLocale,
	isLocale,
	LOCALE_COOKIE,
	localeFromAcceptLanguage,
} from "./locales"

const messages = {
	de: () => import("@/messages/de").then(m => m.default),
	en: () => import("@/messages/en").then(m => m.default),
}

// No i18n routing: the locale comes from the NEXT_LOCALE cookie (kept in sync
// with user_metadata.locale by the proxy), then Accept-Language, then German.
export default getRequestConfig(async () => {
	const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value
	const locale = isLocale(cookieLocale)
		? cookieLocale
		: (localeFromAcceptLanguage((await headers()).get("accept-language")) ??
			defaultLocale)
	return { locale, messages: await messages[locale]() }
})
