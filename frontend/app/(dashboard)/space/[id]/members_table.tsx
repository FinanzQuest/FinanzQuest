"use client"

import { Crown, MoreVertical } from "lucide-react"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { toast } from "sonner"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import SimpleDialog from "@/components/simple_dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
	grantSpaceReward,
	removeSpaceMember,
} from "@/lib/space_dashboard_actions"
import type { SpaceMemberRow } from "@/lib/space_types"
import { dayFormat, numberFormat, signedPercentFormat } from "@/lib/util"
import { cn } from "@/lib/utils"

export interface MemberTableRow extends SpaceMemberRow {
	streak: number
	/** the member's depots in this space, for the reward picker */
	depots: { id: number; name: string }[]
}

const displayName = (m: MemberTableRow) => m.user_name || m.email || "–"

export function MembersTable({
	spaceId,
	data,
}: {
	spaceId: number
	data: MemberTableRow[]
}) {
	const [query, setQuery] = useState("")
	const [removing, setRemoving] = useState<MemberTableRow | null>(null)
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

	function remove(m: MemberTableRow) {
		startTransition(async () => {
			const { error } = await removeSpaceMember(spaceId, m.user_id)
			if (error) toast.error(error.message)
			else {
				toast.success(`${displayName(m)} wurde entfernt`)
				router.refresh()
			}
		})
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>Mitglieder</CardTitle>
				<CardDescription>
					Aktives Depot (zuletzt erstellt): Wert und Rendite seit Start, Rang
					nach Depotwert unter den Mitgliedern.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<Input
					value={query}
					onChange={e => setQuery(e.target.value)}
					placeholder="Name oder E-Mail suchen"
					aria-label="Mitglieder suchen"
					className="sm:max-w-xs"
				/>
				{rows.length === 0 ? (
					<p className="py-8 text-center text-muted-foreground">
						Keine Mitglieder gefunden.
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="text-right">Rang</TableHead>
								<TableHead>Name</TableHead>
								<TableHead className="text-right">Depotwert</TableHead>
								<TableHead className="text-right">Rendite</TableHead>
								<TableHead className="text-right">XP</TableHead>
								<TableHead className="text-right">Serie</TableHead>
								<TableHead className="text-right">Lektionen</TableHead>
								<TableHead>Zuletzt aktiv</TableHead>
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
										<div className="flex items-center gap-2 font-medium">
											{displayName(m)}
											{m.is_owner ? (
												<Crown className="size-3.5 text-muted-foreground" />
											) : null}
											{m.is_space_admin && !m.is_owner ? (
												<Badge variant="secondary">Admin</Badge>
											) : null}
										</div>
										{m.user_name && (
											<div className="text-xs text-muted-foreground">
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
											"text-right tabular-nums",
											m.active_return !== null &&
												m.active_return !== 0 &&
												(m.active_return > 0 ? "text-win" : "text-loss")
										)}
									>
										{m.active_return === null
											? "–"
											: signedPercentFormat.format(m.active_return)}
									</TableCell>
									<TableCell className="text-right tabular-nums">
										{numberFormat.format(m.xp_total)}
									</TableCell>
									<TableCell className="text-right tabular-nums">
										{numberFormat.format(m.streak)}
									</TableCell>
									<TableCell className="text-right tabular-nums">
										{numberFormat.format(m.lessons_completed)}
									</TableCell>
									<TableCell>
										{m.last_active_day
											? dayFormat.format(new Date(m.last_active_day))
											: "–"}
									</TableCell>
									<TableCell>
										<DropdownMenu>
											<DropdownMenuTrigger
												render={
													<Button variant="ghost" size="icon">
														<MoreVertical className="size-4" />
														<span className="sr-only">Aktionen öffnen</span>
													</Button>
												}
											/>
											<DropdownMenuContent align="end">
												<DropdownMenuItem
													disabled={m.depot_ids.length === 0}
													onClick={() => setRewarding(m)}
												>
													Belohnung erteilen
												</DropdownMenuItem>
												<DropdownMenuItem
													disabled={m.joined_at === null}
													onClick={() => setRemoving(m)}
												>
													Aus Space entfernen
												</DropdownMenuItem>
											</DropdownMenuContent>
										</DropdownMenu>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</CardContent>

			<SimpleAlertDialog
				open={removing !== null}
				onOpenChange={o => !o && setRemoving(null)}
				title="Mitglied entfernen"
				description={`${removing ? displayName(removing) : ""} wechselt mit allen Depots in den öffentlichen Space. Der Fortschritt bleibt erhalten.`}
				cancel="Abbrechen"
				confirm="Entfernen"
				onConfirm={() => {
					if (removing) remove(removing)
				}}
			/>
			<SimpleDialog
				title="Belohnung erteilen"
				description={
					rewarding
						? `Virtuelles Guthaben für ${displayName(rewarding)} (auf ein Depot der Person).`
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
		</Card>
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
					toast.success("Belohnung erteilt")
					onDone()
				})
			}}
		>
			{member.depots.length > 1 && (
				<div className="flex flex-col gap-2">
					<Label htmlFor="reward-depot">Depot</Label>
					<NativeSelect
						id="reward-depot"
						className="w-full"
						value={depotId ?? ""}
						onChange={e => setDepotId(Number(e.target.value))}
					>
						{member.depots.map(d => (
							<NativeSelectOption key={d.id} value={d.id}>
								{d.name}
								{d.id === member.active_depot_id ? " (aktiv)" : ""}
							</NativeSelectOption>
						))}
					</NativeSelect>
				</div>
			)}
			<div className="flex flex-col gap-2">
				<Label htmlFor="reward-amount">Betrag</Label>
				<Input
					id="reward-amount"
					type="number"
					step={1}
					value={amount}
					onChange={e => setAmount(e.target.value)}
				/>
			</div>
			<Button type="submit" disabled={!valid || pending || depotId === null}>
				{pending ? "Wird erteilt …" : "Erteilen"}
			</Button>
		</form>
	)
}
