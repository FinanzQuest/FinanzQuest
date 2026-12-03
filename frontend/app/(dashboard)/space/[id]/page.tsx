import { getTranslations } from "next-intl/server"
import { ErrorCard } from "@/components/cards/cards"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { getServerClient, getUser } from "@/lib/auth"
import { getServerFormatters } from "@/lib/server_formatters"
import { msPerDay } from "@/lib/util"
import { MembersTable, type MemberTableRow } from "./members_table"
import { parseSpaceId } from "./space_id"

function median(values: number[]): number | null {
	if (values.length === 0) return null
	const s = [...values].sort((a, b) => a - b)
	const mid = Math.floor(s.length / 2)
	return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export default async function Page(props: { params: Promise<{ id: string }> }) {
	const t = await getTranslations("space")
	const { numberFormat, signedPercentFormat } = await getServerFormatters()
	const spaceId = parseSpaceId((await props.params).id)
	if (spaceId === null) return <ErrorCard error={new Error(t("invalidId"))} />

	const client = await getServerClient()
	const [members, ownerRights, { user }] = await Promise.all([
		client
			.schema("users")
			.rpc("space_members_overview", { p_space_id: spaceId }),
		client
			.schema("users")
			.rpc("has_space_owner_rights", { p_space_id: spaceId }),
		getUser(),
	])
	if (members.error || !members.data) {
		return (
			<ErrorCard error={new Error(members.error?.message ?? t("noData"))} />
		)
	}
	const all = members.data
	const canManageAdmins = ownerRights.data === true
	const callerIsOwner = all.some(m => m.is_owner && m.user_id === user?.id)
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
		depots: m.depot_ids.map(id => ({
			id,
			name: depotNames.get(id) ?? t("depotFallback", { id }),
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
			label: t("kpis.members.label"),
			value: numberFormat.format(students.length),
			hint: t("kpis.members.hint"),
		},
		{
			label: t("kpis.active.label"),
			value: numberFormat.format(active),
			hint: t("kpis.active.hint"),
		},
		{
			label: t("kpis.medianReturn.label"),
			value:
				medianReturn === null ? "–" : signedPercentFormat.format(medianReturn),
			hint: t("kpis.medianReturn.hint"),
		},
		{
			label: t("kpis.lessons.label"),
			value: numberFormat.format(lessons),
			hint: t("kpis.lessons.hint"),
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
			<MembersTable
				spaceId={spaceId}
				data={tableRows}
				canManageAdmins={canManageAdmins}
				callerIsOwner={callerIsOwner}
			/>
		</>
	)
}
