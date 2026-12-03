import type { Locale } from "./i18n/locales"
import type messages from "./messages/de"

// Message keys and ICU arguments are type-checked against the German messages.
declare module "next-intl" {
	interface AppConfig {
		Locale: Locale
		Messages: typeof messages
	}
}
