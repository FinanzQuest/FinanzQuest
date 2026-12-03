import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { buttonVariants } from "@/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { getUserDepots } from "@/lib/depots"
import { ResumeSpaceSetup } from "../spaces/new/_components/resume"
import Inner from "./form"

export default function Page() {
	return (
		<main className="w-full flex justify-center">
			<ResumeSpaceSetup />
			<Card className="w-full max-w-md shadow-2xl">
				<Suspense>
					<DepotGate />
				</Suspense>
			</Card>
		</main>
	)
}

/** The form, or a hint when the user already has a depot (stale tab, back button). */
async function DepotGate() {
	const [depots, t] = await Promise.all([
		getUserDepots(),
		getTranslations("auth.newDepot"),
	])

	return depots.length > 0 ? (
		<>
			<CardHeader className="text-center">
				<CardTitle>{t("existsTitle")}</CardTitle>
				<CardDescription>{t("existsBody")}</CardDescription>
			</CardHeader>
			<CardContent className="flex justify-center">
				{/* plain <a>, no server redirect: a full page load bypasses a
							    stale client cache entry that maps "/" back to here */}
				<a href="/" className={buttonVariants()}>
					{t("toDepot")}
				</a>
			</CardContent>
		</>
	) : (
		<>
			<CardHeader className="text-center">
				<CardTitle>{t("firstTitle")}</CardTitle>
				<CardDescription>{t("firstBody")}</CardDescription>
			</CardHeader>
			<CardContent>
				<Inner />
			</CardContent>
		</>
	)
}
