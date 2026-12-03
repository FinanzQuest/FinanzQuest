import { connection } from "next/server"
import { Suspense } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { getUser } from "@/lib/auth"
import { GuestHint } from "./guest_hint"
import { LanguageRow } from "./language_row"
import { EmailDialog, NameDialog, PendingEmail } from "./profile_forms"
import { SettingsCard, SettingsRow } from "./rows"
import { SoundToggle } from "./sound_toggle"

function initials(name: string) {
	return (
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map(part => part[0]?.toUpperCase())
			.join("") || "?"
	)
}

async function Profile() {
	await connection()
	const { user } = await getUser()
	if (!user) return null
	const isGuest = user.is_anonymous === true
	const name = (user.user_metadata?.name as string | undefined) ?? ""
	const display = isGuest ? "Gast" : name || "Ohne Namen"

	return (
		<>
			<div className="flex flex-row items-center gap-4">
				<Avatar className="size-16">
					<AvatarFallback className="text-xl">
						{initials(display)}
					</AvatarFallback>
				</Avatar>
				<div className="flex min-w-0 flex-col">
					<h1 className="truncate text-2xl font-semibold">{display}</h1>
					{user.email && (
						<span className="truncate text-sm text-muted-foreground">
							{user.email}
						</span>
					)}
				</div>
			</div>
			{isGuest && <GuestHint />}
			<SettingsCard title="Persönliche Daten">
				<SettingsRow
					label="Name"
					action={isGuest ? null : <NameDialog initial={name} />}
				>
					{display}
				</SettingsRow>
				<SettingsRow label="E-Mail" action={isGuest ? null : <EmailDialog />}>
					{user.email ?? "–"}
					{user.new_email && <PendingEmail newEmail={user.new_email} />}
				</SettingsRow>
			</SettingsCard>
			<SettingsCard title="Allgemein">
				<LanguageRow />
				<SoundToggle />
			</SettingsCard>
		</>
	)
}

export default function Page() {
	return (
		<Suspense fallback={<Skeleton className="h-56 w-full rounded-xl" />}>
			<Profile />
		</Suspense>
	)
}
