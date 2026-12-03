import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"

import LoginForm from "./form"
export default async function Page() {
	const t = await getTranslations("auth.login")
	return (
		<main className="w-full flex justify-center">
			<Card className="w-full max-w-md shadow-2xl">
				<CardHeader className="text-center">
					<CardTitle>{t("welcomeTitle")}</CardTitle>
					<CardDescription>{t("welcomeBody")}</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-2">
					<Suspense fallback={null}>
						<LoginForm />
					</Suspense>
				</CardContent>
			</Card>
		</main>
	)
}
