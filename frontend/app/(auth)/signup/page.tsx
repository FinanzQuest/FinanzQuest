import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { Card } from "@/components/ui/card"
import { getUser } from "@/lib/auth"

import SignUpForm from "./form"

async function Content() {
	const [{ user }, t] = await Promise.all([
		getUser(),
		getTranslations("auth.signup"),
	])
	const upgrade = user?.is_anonymous === true

	return (
		<SignUpForm
			mode={upgrade ? "upgrade" : "signup"}
			title={upgrade ? t("titleUpgrade") : t("titleSignup")}
		/>
	)
}

export default function Page() {
	return (
		<main className="w-full flex justify-center">
			<Card className="w-full max-w-md shadow-2xl">
				<Suspense fallback={null}>
					<Content />
				</Suspense>
			</Card>
		</main>
	)
}
