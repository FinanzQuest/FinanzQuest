import { ErrorCard } from "@/components/cards/cards"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { getServerClient } from "@/lib/auth"
import { currencyFormat } from "@/lib/cash_display_string"
import { type SpaceMemberRow, untyped } from "@/lib/space_types"
import { msPerDay, numberFormat } from "@/lib/util"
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
	// depot values rank the students; admins are listed but not ranked
	const ranked = [...all]
		.filter(m => !m.is_space_admin)
		.sort((a, b) => b.total_value - a.total_value)
	const rankOf = new Map(ranked.map((m, i) => [m.user_id, i + 1] as const))

	const tableRows: MemberTableRow[] = all.map(m => ({
		...m,
		rank: rankOf.get(m.user_id) ?? null,
		streak: streaks.get(m.user_id) ?? 0,
	}))

	const students = all.filter(m => !m.is_space_admin)
	const weekAgo = Date.now() - 7 * msPerDay
	const active = students.filter(
		m => m.last_active_day && new Date(m.last_active_day).getTime() >= weekAgo
	).length
	const medianValue = median(
		students.filter(m => m.depot_ids.length > 0).map(m => m.total_value)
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
			label: "Median Depotwert",
			value: medianValue === null ? "–" : currencyFormat.format(medianValue),
			hint: "Über alle Depots der Mitglieder",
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
