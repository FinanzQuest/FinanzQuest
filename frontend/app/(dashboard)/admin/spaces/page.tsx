import Link from "next/link"
import { ErrorCard } from "@/components/cards/cards"
import { PageShell } from "@/components/page_shell"
import { Badge } from "@/components/ui/badge"
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
import { getServerClient } from "@/lib/auth"
import { hasSpecialRoles } from "@/lib/db"
import { type SpaceCreationKeyRow, untyped } from "@/lib/space_types"
import { formatDateString } from "@/lib/util"
import { KeyManager } from "./key_manager"

interface SpaceListRow {
	id: number
	name: string
	is_public: boolean
	created_at: string
	archived_at: string | null
}
interface AdminRow {
	space_id: number
	user_id: string
	is_owner: boolean
}

export default async function Page() {
	const client = await getServerClient()
	const { error, hasPermission } = await hasSpecialRoles(["admin"], client)
	if (error || !hasPermission) {
		return <ErrorCard error={error || new Error("Permission denied")} />
	}

	const users = untyped(client).schema("users")
	const [spaces, members, admins, keys, profiles] = await Promise.all([
		users
			.from("spaces")
			.select("id, name, is_public, created_at, archived_at")
			.order("created_at", { ascending: false }),
		users.from("space_memberships").select("space_id"),
		users.from("space_admins").select("space_id, user_id, is_owner"),
		users
			.from("space_creation_keys")
			.select(
				"key_id, minted_at, expires_at, note, redeemed_at, redeemed_by, space_id, revoked_at"
			)
			.order("minted_at", { ascending: false }),
		users.rpc("get_all_profiles"),
	])
	const failed = spaces.error || members.error || admins.error || keys.error
	if (failed) return <ErrorCard error={new Error(failed.message)} />

	const spaceRows = (spaces.data ?? []) as SpaceListRow[]
	const adminRows = (admins.data ?? []) as AdminRow[]
	const names = new Map<string, string>(
		((profiles.data ?? []) as { user_id: string; name: string }[]).map(p => [
			p.user_id,
			p.name,
		])
	)
	const counts = new Map<number, number>()
	for (const m of (members.data ?? []) as { space_id: number }[]) {
		counts.set(m.space_id, (counts.get(m.space_id) ?? 0) + 1)
	}

	return (
		<PageShell>
			<h1 className="text-2xl font-semibold">Spaces</h1>

			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold">Alle Spaces</h2>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Name</TableHead>
							<TableHead className="text-right">Mitglieder</TableHead>
							<TableHead>Admins</TableHead>
							<TableHead>Erstellt</TableHead>
							<TableHead>Status</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{spaceRows.map(s => {
							const sa = adminRows
								.filter(a => a.space_id === s.id)
								.sort((a, b) => Number(b.is_owner) - Number(a.is_owner))
							return (
								<TableRow key={s.id}>
									<TableCell className="font-medium">
										<Link href={`/space/${s.id}`} className="hover:underline">
											{s.name}
										</Link>
										{s.is_public && (
											<Badge variant="secondary" className="ml-2">
												Öffentlich
											</Badge>
										)}
									</TableCell>
									<TableCell className="text-right tabular-nums">
										{s.is_public ? "alle ohne Space" : (counts.get(s.id) ?? 0)}
									</TableCell>
									<TableCell>
										{sa.length === 0
											? "–"
											: sa
													.map(
														a =>
															`${names.get(a.user_id) ?? "Unbekannt"}${a.is_owner ? " (Owner)" : ""}`
													)
													.join(", ")}
									</TableCell>
									<TableCell>{formatDateString(s.created_at)}</TableCell>
									<TableCell>
										{s.archived_at
											? `Archiviert ${formatDateString(s.archived_at)}`
											: "Aktiv"}
									</TableCell>
								</TableRow>
							)
						})}
					</TableBody>
				</Table>
			</section>

			<KeyManager
				keys={(keys.data ?? []) as SpaceCreationKeyRow[]}
				spaceNames={Object.fromEntries(spaceRows.map(s => [s.id, s.name]))}
				userNames={Object.fromEntries(names)}
			/>
		</PageShell>
	)
}
