import { connection } from "next/server"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { getUser } from "@/lib/auth"
import { GuestHint } from "../guest_hint"
import { SettingsCard, SettingsRow } from "../rows"
import { PasswordDialog } from "./password_dialog"

async function Security() {
	await connection()
	const t = await getTranslations("settings.security")
	const { user } = await getUser()
	if (!user) return null
	if (user.is_anonymous) return <GuestHint />
	return (
		<SettingsCard title={t("card")}>
			<SettingsRow label={t("password")} action={<PasswordDialog />}>
				<span className="tracking-widest">••••••••</span>
			</SettingsRow>
		</SettingsCard>
	)
}

export default async function Page() {
	const t = await getTranslations("settings.security")
	return (
		<>
			<h1 className="text-2xl font-semibold">{t("title")}</h1>
			<Suspense fallback={<Skeleton className="h-32 w-full rounded-xl" />}>
				<Security />
			</Suspense>
		</>
	)
}
