"use client"

import {
	Crown,
	Gift,
	ShieldCheck,
	ShieldMinus,
	ShieldPlus,
	UserCog,
	UserMinus,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { toast } from "sonner"
import { DataTableCard } from "@/components/data_table_card"
import { RowActions } from "@/components/row_actions"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import SimpleDialog from "@/components/simple_dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
import { currencyFormat } from "@/lib/cash_display_string"
import {
	addSpaceAdmin,
	grantSpaceReward,
	removeSpaceAdmin,
	removeSpaceMember,
	transferSpaceOwner,
} from "@/lib/space_dashboard_actions"
import type { SpaceMemberRow } from "@/lib/space_types"
import { useFormatters } from "@/lib/use_formatters"
import { cn } from "@/lib/utils"

export interface MemberTableRow extends SpaceMemberRow {
	streak: number
	/** the member's depots in this space, for the reward picker */
	depots: { id: number; name: string }[]
}

const displayName = (m: MemberTableRow) => m.user_name || m.email || "–"

type MemberAction = "remove" | "makeAdmin" | "removeAdmin" | "transfer"

export function MembersTable({
	spaceId,
	data,
	canManageAdmins,
	callerIsOwner,
}: {
	spaceId: number
	data: MemberTableRow[]
	/** users.has_space_owner_rights(spaceId), decided server-side */
	canManageAdmins: boolean
	/** the caller is the space's owner (not just a platform admin) */
	callerIsOwner: boolean
}) {
	const t = useTranslations("space.members")
	const { dayFormat, numberFormat, signedPercentFormat } = useFormatters()
	const [query, setQuery] = useState("")
	const [pendingAction, setPendingAction] = useState<{
		kind: MemberAction
		member: MemberTableRow
	} | null>(null)
	const [rewarding, setRewarding] = useState<MemberTableRow | null>(null)
	const [, startTransition] = useTransition()
	const router = useRouter()

	const rows = useMemo(() => {
		const q = query.trim().toLowerCase()
		return data.filter(
			m =>
				!q ||
				(m.email ?? "").toLowerCase().includes(q) ||
				(m.user_name ?? "").toLowerCase().includes(q)
		)
	}, [data, query])

	function run(kind: MemberAction, m: MemberTableRow) {
		const call = {
			remove: removeSpaceMember,
			makeAdmin: addSpaceAdmin,
			removeAdmin: removeSpaceAdmin,
			transfer: transferSpaceOwner,
		}[kind]
		startTransition(async () => {
			const { error } = await call(spaceId, m.user_id)
			if (error) toast.error(error.message)
			else {
				toast.success(t(`done.${kind}`, { name: displayName(m) }))
				router.refresh()
			}
		})
	}

	const name = pendingAction ? displayName(pendingAction.member) : ""
	const role = callerIsOwner ? "owner" : "admin"
	const confirmCopy = (kind: MemberAction) => ({
		title: t(`confirm.${kind}.title`),
		description: t(`confirm.${kind}.description`, { name, role }),
		confirm: t(`confirm.${kind}.confirm`),
	})

	return (
		<>
			<DataTableCard
				title={t("title")}
				description={t("description")}
				search={{
					value: query,
					onChange: setQuery,
					placeholder: t("searchPlaceholder"),
					label: t("searchLabel"),
				}}
				isEmpty={rows.length === 0}
				empty={t("empty")}
			>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="text-right">{t("columns.rank")}</TableHead>
							<TableHead>{t("columns.name")}</TableHead>
							<TableHead className="text-right">{t("columns.value")}</TableHead>
							<TableHead className="hidden text-right sm:table-cell">
								{t("columns.return")}
							</TableHead>
							<TableHead className="hidden text-right md:table-cell">
								{t("columns.xp")}
							</TableHead>
							<TableHead className="hidden text-right md:table-cell">
								{t("columns.streak")}
							</TableHead>
							<TableHead className="hidden text-right lg:table-cell">
								{t("columns.lessons")}
							</TableHead>
							<TableHead className="hidden lg:table-cell">
								{t("columns.lastActive")}
							</TableHead>
							<TableHead className="w-10" />
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map(m => (
							<TableRow key={m.user_id}>
								<TableCell className="text-right tabular-nums">
									{m.space_rank ?? "–"}
								</TableCell>
								<TableCell>
									<div className="flex max-w-24 items-center gap-2 font-medium sm:max-w-56">
										<span className="truncate" title={displayName(m)}>
											{displayName(m)}
										</span>
										{m.is_owner ? (
											<Crown className="size-3.5 shrink-0 text-muted-foreground" />
										) : null}
										{m.is_space_admin && !m.is_owner ? (
											<>
												<ShieldCheck
													className="size-3.5 shrink-0 text-muted-foreground sm:hidden"
													aria-label={t("admin")}
												/>
												<Badge
													variant="secondary"
													className="hidden shrink-0 sm:inline-flex"
												>
													{t("admin")}
												</Badge>
											</>
										) : null}
									</div>
									{m.user_name && (
										<div className="max-w-24 truncate text-xs text-muted-foreground sm:max-w-56">
											{m.email}
										</div>
									)}
								</TableCell>
								<TableCell className="text-right tabular-nums">
									{m.active_value === null
										? "–"
										: currencyFormat.format(m.active_value)}
								</TableCell>
								<TableCell
									className={cn(
										"hidden text-right tabular-nums sm:table-cell",
										m.active_return !== null &&
											m.active_return !== 0 &&
											(m.active_return > 0 ? "text-win" : "text-loss")
									)}
								>
									{m.active_return === null
										? "–"
										: signedPercentFormat.format(m.active_return)}
								</TableCell>
								<TableCell className="hidden text-right tabular-nums md:table-cell">
									{numberFormat.format(m.xp_total)}
								</TableCell>
								<TableCell className="hidden text-right tabular-nums md:table-cell">
									{numberFormat.format(m.streak)}
								</TableCell>
								<TableCell className="hidden text-right tabular-nums lg:table-cell">
									{numberFormat.format(m.lessons_completed)}
								</TableCell>
								<TableCell className="hidden lg:table-cell">
									{m.last_active_day
										? dayFormat.format(new Date(m.last_active_day))
										: "–"}
								</TableCell>
								<TableCell>
									<RowActions
										label={t("actionsFor", { name: displayName(m) })}
										items={[
											{
												label: t("actions.reward"),
												icon: Gift,
												disabled: m.depot_ids.length === 0,
												onSelect: () => setRewarding(m),
											},
											{
												label: t("actions.makeAdmin"),
												icon: ShieldPlus,
												hidden: !canManageAdmins || m.is_space_admin,
												onSelect: () =>
													setPendingAction({ kind: "makeAdmin", member: m }),
											},
											{
												label: t("actions.removeAdmin"),
												icon: ShieldMinus,
												hidden:
													!canManageAdmins || !m.is_space_admin || m.is_owner,
												onSelect: () =>
													setPendingAction({ kind: "removeAdmin", member: m }),
											},
											{
												label: t("actions.transfer"),
												icon: UserCog,
												hidden:
													!canManageAdmins || !m.is_space_admin || m.is_owner,
												onSelect: () =>
													setPendingAction({ kind: "transfer", member: m }),
											},
											{
												label: t("actions.remove"),
												icon: UserMinus,
												destructive: true,
												separatorBefore: true,
												disabled: m.joined_at === null || m.is_owner,
												onSelect: () =>
													setPendingAction({ kind: "remove", member: m }),
											},
										]}
									/>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</DataTableCard>

			<SimpleAlertDialog
				open={pendingAction !== null}
				onOpenChange={o => !o && setPendingAction(null)}
				title={pendingAction ? confirmCopy(pendingAction.kind).title : null}
				description={
					pendingAction ? confirmCopy(pendingAction.kind).description : null
				}
				cancel={t("cancel")}
				destructive={
					pendingAction?.kind === "remove" ||
					pendingAction?.kind === "removeAdmin"
				}
				confirm={pendingAction ? confirmCopy(pendingAction.kind).confirm : ""}
				onConfirm={() => {
					if (pendingAction) run(pendingAction.kind, pendingAction.member)
				}}
			/>
			<SimpleDialog
				title={t("reward.title")}
				description={
					rewarding
						? t("reward.description", { name: displayName(rewarding) })
						: null
				}
				open={rewarding !== null}
				onOpenChange={o => !o && setRewarding(null)}
			>
				{rewarding && (
					<RewardDialogForm
						spaceId={spaceId}
						member={rewarding}
						onDone={() => {
							setRewarding(null)
							router.refresh()
						}}
					/>
				)}
			</SimpleDialog>
		</>
	)
}

function RewardDialogForm({
	spaceId,
	member,
	onDone,
}: {
	spaceId: number
	member: MemberTableRow
	onDone: () => void
}) {
	const t = useTranslations("space.members.reward")
	const [amount, setAmount] = useState("100")
	// default: the active (most recent) depot, else the first one
	const [depotId, setDepotId] = useState(
		member.active_depot_id ?? member.depots[0]?.id ?? null
	)
	const [pending, startTransition] = useTransition()
	const value = Number(amount)
	const valid = Number.isInteger(value) && value !== 0

	return (
		<form
			className="flex flex-col gap-4"
			onSubmit={e => {
				e.preventDefault()
				if (!valid) return
				startTransition(async () => {
					if (depotId === null) return
					const { error } = await grantSpaceReward(spaceId, depotId, value)
					if (error) {
						toast.error(error.message)
						return
					}
					toast.success(t("success"))
					onDone()
				})
			}}
		>
			{member.depots.length > 1 && (
				<div className="flex flex-col gap-2">
					<Label htmlFor="reward-depot">{t("depot")}</Label>
					<NativeSelect
						id="reward-depot"
						className="w-full"
						value={depotId ?? ""}
						onChange={e => setDepotId(Number(e.target.value))}
					>
						{member.depots.map(d => (
							<NativeSelectOption key={d.id} value={d.id}>
								{d.name}
								{d.id === member.active_depot_id ? t("activeSuffix") : ""}
							</NativeSelectOption>
						))}
					</NativeSelect>
				</div>
			)}
			<div className="flex flex-col gap-2">
				<Label htmlFor="reward-amount">{t("amount")}</Label>
				<Input
					id="reward-amount"
					type="number"
					step={1}
					value={amount}
					onChange={e => setAmount(e.target.value)}
				/>
			</div>
			<Button type="submit" disabled={!valid || pending || depotId === null}>
				{pending ? t("submitting") : t("submit")}
			</Button>
		</form>
	)
}
