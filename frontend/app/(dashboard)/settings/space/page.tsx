import { connection } from "next/server"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient } from "@/lib/auth"
import { LeaveButton } from "./leave_button"

async function Content() {
	const t = await getTranslations("settings.space")
	await connection()
	const client = await getServerClient()
	const { data, error } = await client.schema("users").rpc("my_space")
	const space = data?.[0]
	if (error || !space) {
		return (
			<p className="text-sm text-muted-foreground">
				{t("loadFailed")}
			</p>
		)
	}
	if (space.is_public) {
		return (
			<p className="text-sm text-muted-foreground">
				{t("public")}
			</p>
		)
	}
	return (
		<div className="flex flex-col gap-4">
			<p className="text-sm">
				{t.rich("memberOf", {
					name: space.name,
					b: chunks => <span className="font-medium">{chunks}</span>,
				})}
			</p>
			<LeaveButton name={space.name} />
		</div>
	)
}

export default async function Page() {
	const t = await getTranslations("settings.space")
	return (
		<>
			<h1 className="text-2xl font-semibold">{t("title")}</h1>
			<Card>
				<CardHeader>
					<CardTitle>{t("cardTitle")}</CardTitle>
					<CardDescription>
						{t("cardDescription")}
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Suspense fallback={<Skeleton className="h-16 w-full" />}>
						<Content />
					</Suspense>
				</CardContent>
			</Card>
		</>
	)
}
