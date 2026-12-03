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
import { getUser } from "@/lib/auth"
import { DeleteAccountForm } from "./delete_form"

async function Form() {
	await connection()
	const { user } = await getUser()
	if (!user) return null
	return <DeleteAccountForm isGuest={user.is_anonymous === true} />
}

export default async function Page() {
	const t = await getTranslations("settings.account")
	return (
		<>
			<h1 className="text-2xl font-semibold">{t("title")}</h1>
			<Card className="border-destructive/50">
				<CardHeader>
					<CardTitle className="text-destructive">
						{t("cardTitle")}
					</CardTitle>
					<CardDescription>
						{t("cardDescription")}
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-6">
					<ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
						<li>{t("soloDepots")}</li>
						<li>{t("progress")}</li>
						<li>{t("sharedDepots")}</li>
					</ul>
					<Suspense fallback={<Skeleton className="h-24 w-full" />}>
						<Form />
					</Suspense>
				</CardContent>
			</Card>
		</>
	)
}
