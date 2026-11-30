"use client"

import {
	Archive,
	ArchiveRestore,
	Copy,
	Pencil,
	Rocket,
	Trash2,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { toast } from "sonner"
import { DataTableCard } from "@/components/data_table_card"
import { RowActions } from "@/components/row_actions"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
import { dayFormat, numberFormat } from "@/lib/util"
import type { ScenarioStatus } from "../../scenarios/_lib/scenario_types"
import {
	SCENARIO_CONFIRM,
	type ScenarioAction,
	STATUS_LABEL,
} from "./_lib/admin_constants"
import {
	archiveScenario,
	deleteScenario,
	duplicateScenario,
	publishScenario,
	unarchiveScenario,
} from "./actions"

export interface ScenarioTableRow {
	id: number
	title: string
	status: ScenarioStatus
	symbol: string | null
	runs: number
	updated_at: string
}

type Action = ScenarioAction

const SUCCESS: Record<Action, string> = {
	publish: "Veröffentlicht.",
	archive: "Archiviert.",
	unarchive: "Als Entwurf wiederhergestellt.",
	delete: "Gelöscht.",
}

export function ScenariosTable({ data }: { data: ScenarioTableRow[] }) {
	const router = useRouter()
	const [query, setQuery] = useState("")
	const [status, setStatus] = useState<ScenarioStatus | "all">("all")
	const [pending, setPending] = useState<{
		action: Action
		row: ScenarioTableRow
	} | null>(null)
	const [, startTransition] = useTransition()

	const rows = useMemo(() => {
		const q = query.trim().toLowerCase()
		return data.filter(
			s =>
				(status === "all" || s.status === status) &&
				(!q ||
					s.title.toLowerCase().includes(q) ||
					(s.symbol ?? "").toLowerCase().includes(q))
		)
	}, [data, query, status])

	function runAction(action: Action, row: ScenarioTableRow) {
		startTransition(async () => {
			const call = {
				publish: publishScenario,
				archive: archiveScenario,
				unarchive: unarchiveScenario,
				delete: deleteScenario,
			}[action]
			const { error } = await call(row.id)
			if (error) {
				toast.error(error)
				return
			}
			toast.success(SUCCESS[action])
			router.refresh()
		})
	}

	function duplicate(row: ScenarioTableRow) {
		startTransition(async () => {
			const { res, error } = await duplicateScenario(row.id)
			if (error || !res) {
				toast.error(error)
				return
			}
			toast.success("Kopie als Entwurf angelegt.")
			router.push(`/admin/scenarios/${res.id}`)
		})
	}

	return (
		<DataTableCard
			title="Szenarien"
			action={
				<Link href="/admin/scenarios/new" className={buttonVariants()}>
					Neues Szenario
				</Link>
			}
			search={{
				value: query,
				onChange: setQuery,
				placeholder: "Titel oder Symbol suchen",
				label: "Szenarien suchen",
			}}
			toolbar={
				<NativeSelect
					aria-label="Status filtern"
					value={status}
					onChange={e => setStatus(e.target.value as ScenarioStatus | "all")}
				>
					<NativeSelectOption value="all">Alle Status</NativeSelectOption>
					{(Object.keys(STATUS_LABEL) as ScenarioStatus[]).map(k => (
						<NativeSelectOption key={k} value={k}>
							{STATUS_LABEL[k]}
						</NativeSelectOption>
					))}
				</NativeSelect>
			}
			isEmpty={rows.length === 0}
			empty={
				data.length === 0
					? "Noch keine Szenarien."
					: "Keine Szenarien gefunden."
			}
			overlays={
				<>
					<SimpleAlertDialog
						open={pending !== null}
						onOpenChange={o => !o && setPending(null)}
						title={pending ? SCENARIO_CONFIRM[pending.action].title : null}
						description={
							pending
								? `${pending.row.title}: ${SCENARIO_CONFIRM[pending.action].description(pending.row.runs)}`
								: null
						}
						cancel="Abbrechen"
						destructive={
							pending?.action === "delete" || pending?.action === "archive"
						}
						confirm={pending ? SCENARIO_CONFIRM[pending.action].confirm : ""}
						onConfirm={() => {
							if (pending) runAction(pending.action, pending.row)
						}}
					/>
				</>
			}
		>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Titel</TableHead>
						<TableHead>Status</TableHead>
						<TableHead className="text-right">Durchläufe</TableHead>
						<TableHead>Aktualisiert</TableHead>
						<TableHead className="w-10" />
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map(s => (
						<TableRow key={s.id}>
							<TableCell>
								<Link
									href={`/admin/scenarios/${s.id}`}
									className="font-medium hover:underline"
								>
									{s.title}
								</Link>
								{s.symbol && (
									<div className="text-xs text-muted-foreground">
										{s.symbol}
									</div>
								)}
							</TableCell>
							<TableCell>
								<Badge
									variant={s.status === "published" ? "default" : "outline"}
								>
									{STATUS_LABEL[s.status]}
								</Badge>
							</TableCell>
							<TableCell className="text-right tabular-nums">
								{numberFormat.format(s.runs)}
							</TableCell>
							<TableCell className="whitespace-nowrap">
								{dayFormat.format(new Date(s.updated_at))}
							</TableCell>
							<TableCell>
								<RowActions
									items={[
										{
											label: "Bearbeiten",
											icon: Pencil,
											href: `/admin/scenarios/${s.id}`,
										},
										{
											label: "Duplizieren",
											icon: Copy,
											onSelect: () => duplicate(s),
										},
										{
											label: "Veröffentlichen",
											icon: Rocket,
											hidden: s.status !== "draft",
											onSelect: () => setPending({ action: "publish", row: s }),
										},
										{
											label: "Archivieren",
											icon: Archive,
											hidden: s.status === "archived",
											onSelect: () => setPending({ action: "archive", row: s }),
										},
										{
											label: "Wiederherstellen als Entwurf",
											icon: ArchiveRestore,
											hidden: s.status !== "archived" || s.runs > 0,
											onSelect: () =>
												setPending({ action: "unarchive", row: s }),
										},
										{
											label: "Löschen",
											icon: Trash2,
											destructive: true,
											separatorBefore: true,
											onSelect: () => setPending({ action: "delete", row: s }),
										},
									]}
								/>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</DataTableCard>
	)
}
