import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { Wizard } from "./wizard"

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations("auth.spaces")
	return { title: t("metaTitle") }
}

export default function Page() {
	return (
		<main className="w-full flex justify-center">
			<Wizard />
		</main>
	)
}
