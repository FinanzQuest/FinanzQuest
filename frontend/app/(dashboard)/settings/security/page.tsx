import { connection } from "next/server"
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { getUser } from "@/lib/auth"
import { GuestHint } from "../guest_hint"
import { SettingsCard, SettingsRow } from "../rows"
import { PasswordDialog } from "./password_dialog"

async function Security() {
	await connection()
	const { user } = await getUser()
	if (!user) return null
	if (user.is_anonymous) return <GuestHint />
	return (
		<SettingsCard title="Anmeldung">
			<SettingsRow label="Passwort" action={<PasswordDialog />}>
				<span className="tracking-widest">••••••••</span>
			</SettingsRow>
		</SettingsCard>
	)
}

export default function Page() {
	return (
		<>
			<h1 className="text-2xl font-semibold">Sicherheit</h1>
			<Suspense fallback={<Skeleton className="h-32 w-full rounded-xl" />}>
				<Security />
			</Suspense>
		</>
	)
}
