import { ErrorCard } from "@/components/cards/cards"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { getServerClient } from "@/lib/auth"
import { type SpaceMemberRow, untyped } from "@/lib/space_types"
import { msPerDay, numberFormat, signedPercentFormat } from "@/lib/util"
import { usersClient } from "../../tutorial/_engine/db_types"
import { MembersTable, type MemberTableRow } from "./members_table"
import { parseSpaceId } from "./space_id"

function median(values: number[]): number | null {
	if (values.length === 0) return null
	const s = [...values].sort((a, b) => a - b)
	const mid = Math.floor(s.length / 2)
	return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export default async function Page(props: { params: Promise<{ id: string }> }) {
	const spaceId = parseSpaceId((await props.params).id)
	if (spaceId === null) return <ErrorCard error={new Error("Ungültige ID")} />

	const client = await getServerClient()
	const [members, learning] = await Promise.all([
		untyped(client)
			.schema("users")
			.rpc("space_members_overview", { p_space_id: spaceId }),
		usersClient(client).rpc("tutorial_class_overview", {
			p_space_id: spaceId,
		}),
	])
	if (members.error || !members.data) {
		return (
			<ErrorCard error={new Error(members.error?.message ?? "Keine Daten")} />
		)
	}
	// streak only exists in the learning overview (best effort)
	const streaks = new Map(
		(learning.data ?? []).map(r => [r.user_id, r.streak] as const)
	)

	const all = members.data as SpaceMemberRow[]
	// depot names for the reward picker (RLS: managers see the space's depots)
	const depotIds = all.flatMap(m => m.depot_ids)
	const depotRes =
		depotIds.length > 0
			? await client
					.schema("depots")
					.from("depots")
					.select("id, name")
					.in("id", depotIds)
			: { data: [], error: null }
	if (depotRes.error) {
		return <ErrorCard error={new Error(depotRes.error.message)} />
	}
	const depotNames = new Map(
		(depotRes.data ?? []).map(d => [d.id, d.name] as const)
	)

	const tableRows: MemberTableRow[] = all.map(m => ({
		...m,
		streak: streaks.get(m.user_id) ?? 0,
		depots: m.depot_ids.map(id => ({
			id,
			name: depotNames.get(id) ?? `Depot ${id}`,
		})),
	}))

	const students = all.filter(m => !m.is_space_admin)
	const weekAgo = Date.now() - 7 * msPerDay
	const active = students.filter(
		m => m.last_active_day && new Date(m.last_active_day).getTime() >= weekAgo
	).length
	const medianReturn = median(
		students.flatMap(m => (m.active_return === null ? [] : [m.active_return]))
	)
	const lessons = students.reduce((sum, m) => sum + m.lessons_completed, 0)

	const kpis: { label: string; value: string; hint: string }[] = [
		{
			label: "Mitglieder",
			value: numberFormat.format(students.length),
			hint: "Schülerinnen und Schüler im Space",
		},
		{
			label: "Aktiv (7 Tage)",
			value: numberFormat.format(active),
			hint: "Zuletzt im Tutorial aktiv",
		},
		{
			label: "Median Rendite",
			value:
				medianReturn === null ? "–" : signedPercentFormat.format(medianReturn),
			hint: "Aktives Depot seit Start",
		},
		{
			label: "Abgeschlossene Lektionen",
			value: numberFormat.format(lessons),
			hint: "Summe über alle Mitglieder",
		},
	]

	return (
		<>
			<section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				{kpis.map(k => (
					<Card key={k.label}>
						<CardHeader>
							<CardDescription>{k.label}</CardDescription>
							<CardTitle className="text-2xl font-bold tabular-nums">
								{k.value}
							</CardTitle>
						</CardHeader>
						<CardContent className="text-xs text-muted-foreground">
							{k.hint}
						</CardContent>
					</Card>
				))}
			</section>
			<MembersTable spaceId={spaceId} data={tableRows} />
		</>
	)
}
