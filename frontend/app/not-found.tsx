import { getTranslations } from "next-intl/server"
import { StatusPage } from "@/components/status_page"
import de from "@/messages/de/nav.json"

// Must render even if the locale can't be resolved: fall back to German.
async function getCopy() {
	try {
		const t = await getTranslations("nav.notFound")
		return { title: t("title"), message: t("message") }
	} catch {
		return de.notFound
	}
}

export default async function NotFound() {
	const { title, message } = await getCopy()
	return <StatusPage code="404" title={title} message={message} />
}
