import { getLocale, getTranslations } from "next-intl/server"
import { defaultLocale, isLocale } from "@/i18n/locales"
import { LanguageSelect } from "./language_select"
import { SettingsRow } from "./rows"

/** Settings row with the UI language picker. */
export async function LanguageRow() {
	const [current, t, tCommon] = await Promise.all([
		getLocale(),
		getTranslations("settings.language"),
		getTranslations("common"),
	])
	const locale = isLocale(current) ? current : defaultLocale
	return (
		<SettingsRow
			label={t("label")}
			action={
				<LanguageSelect
					locale={locale}
					options={{ de: t("options.de"), en: t("options.en") }}
					label={t("select")}
					saveFailed={tCommon("saveFailed")}
				/>
			}
		>
			{t("description")}
		</SettingsRow>
	)
}
