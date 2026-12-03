import { connection } from "next/server"
import { Suspense } from "react"
import { ErrorCard } from "@/components/cards/cards"
import { PageShell } from "@/components/page_shell"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient } from "@/lib/auth"
import { hasSpecialRoles } from "@/lib/db"
import { KeyManager } from "./key_manager"
import { SpacesTable } from "./spaces_table"

export default function Page() {
	return (
		<PageShell>
			<h1 className="text-2xl font-semibold">Spaces</h1>
			<Suspense fallback={<Skeleton className="h-64 w-full" />}>
				<Content />
			</Suspense>
		</PageShell>
	)
}

async function Content() {
	// per user: the auth client reads the clock before the cookies
	await connection()
	const client = await getServerClient()
	const { error, hasPermission } = await hasSpecialRoles(["admin"], client)
	if (error || !hasPermission) {
		return <ErrorCard error={error || new Error("Permission denied")} />
	}

	const users = client.schema("users")
	const [spaces, members, admins, keys, profiles] = await Promise.all([
		users
			.from("spaces")
			.select("id, name, is_public, created_at, archived_at")
			.order("created_at", { ascending: false })
			.limit(500),
		users.from("space_memberships").select("space_id").limit(5000),
		users
			.from("space_admins")
			.select("space_id, user_id, is_owner")
			.limit(2000),
		users
			.from("space_creation_keys")
			.select(
				"key_id, minted_at, expires_at, note, redeemed_at, redeemed_by, space_id, revoked_at"
			)
			.order("minted_at", { ascending: false })
			.limit(500),
		users.rpc("get_all_profiles").limit(5000),
	])
	const failed = spaces.error || members.error || admins.error || keys.error
	if (failed) return <ErrorCard error={new Error(failed.message)} />

	const spaceRows = spaces.data ?? []
	const adminRows = admins.data ?? []
	const names = new Map<string, string>(
		(profiles.data ?? []).map(p => [p.user_id, p.name])
	)
	const counts = new Map<number, number>()
	for (const m of members.data ?? []) {
		counts.set(m.space_id, (counts.get(m.space_id) ?? 0) + 1)
	}

	return (
		<>
			<SpacesTable
				data={spaceRows.map(s => ({
					...s,
					members: counts.get(s.id) ?? 0,
					admins: adminRows
						.filter(a => a.space_id === s.id)
						.sort((a, b) => Number(b.is_owner) - Number(a.is_owner))
						.map(
							a =>
								`${names.get(a.user_id) ?? "Unbekannt"}${a.is_owner ? " (Owner)" : ""}`
						)
						.join(", "),
				}))}
			/>

			<KeyManager
				keys={keys.data ?? []}
				spaceNames={Object.fromEntries(spaceRows.map(s => [s.id, s.name]))}
				userNames={Object.fromEntries(names)}
			/>
		</>
	)
}
