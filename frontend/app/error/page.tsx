import { getTranslations } from "next-intl/server"
import { StatusPage } from "@/components/status_page"
import de from "@/messages/de/nav.json"

// Must render even if the locale can't be resolved: fall back to German.
async function getCopy() {
	try {
		const t = await getTranslations("nav.error")
		return { title: t("title"), message: t("message") }
	} catch {
		return de.error
	}
}

export default async function ErrorPage() {
	const { title, message } = await getCopy()
	return <StatusPage title={title} message={message} />
}
