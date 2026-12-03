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
import { useTranslations } from "next-intl"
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
import { useFormatters } from "@/lib/use_formatters"
import type { ScenarioStatus } from "../../scenarios/_lib/scenario_types"
import { type ScenarioAction, STATUSES } from "./_lib/admin_constants"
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

const SUCCESS_KEY = {
	publish: "published",
	archive: "archived",
	unarchive: "unarchived",
	delete: "deleted",
} as const

export function ScenariosTable({ data }: { data: ScenarioTableRow[] }) {
	const t = useTranslations("scenarios.admin")
	const { dayFormat, numberFormat } = useFormatters()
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
			toast.success(t(`toast.${SUCCESS_KEY[action]}`))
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
			toast.success(t("toast.copied"))
			router.push(`/admin/scenarios/${res.id}`)
		})
	}

	return (
		<DataTableCard
			title={t("table.title")}
			action={
				<Link href="/admin/scenarios/new" className={buttonVariants()}>
					{t("table.new")}
				</Link>
			}
			search={{
				value: query,
				onChange: setQuery,
				placeholder: t("table.searchPlaceholder"),
				label: t("table.searchLabel"),
			}}
			toolbar={
				<NativeSelect
					aria-label={t("table.filterStatus")}
					value={status}
					onChange={e => setStatus(e.target.value as ScenarioStatus | "all")}
				>
					<NativeSelectOption value="all">
						{t("table.allStatus")}
					</NativeSelectOption>
					{STATUSES.map(k => (
						<NativeSelectOption key={k} value={k}>
							{t(`status.${k}`)}
						</NativeSelectOption>
					))}
				</NativeSelect>
			}
			isEmpty={rows.length === 0}
			empty={data.length === 0 ? t("table.none") : t("table.noMatch")}
			overlays={
				<SimpleAlertDialog
					open={pending !== null}
					onOpenChange={o => !o && setPending(null)}
					title={pending ? t(`confirm.${pending.action}.title`) : null}
					description={
						pending
							? `${pending.row.title}: ${
									pending.action === "delete" && pending.row.runs > 0
										? t("confirm.delete.descriptionRuns", {
												runs: pending.row.runs,
											})
										: t(`confirm.${pending.action}.description`)
								}`
							: null
					}
					cancel={t("table.cancel")}
					destructive={
						pending?.action === "delete" || pending?.action === "archive"
					}
					confirm={pending ? t(`confirm.${pending.action}.confirm`) : ""}
					onConfirm={() => {
						if (pending) runAction(pending.action, pending.row)
					}}
				/>
			}
		>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>{t("table.colTitle")}</TableHead>
						<TableHead>{t("table.colStatus")}</TableHead>
						<TableHead className="text-right">{t("table.colRuns")}</TableHead>
						<TableHead>{t("table.colUpdated")}</TableHead>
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
									{t(`status.${s.status}`)}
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
											label: t("table.edit"),
											icon: Pencil,
											href: `/admin/scenarios/${s.id}`,
										},
										{
											label: t("table.duplicate"),
											icon: Copy,
											onSelect: () => duplicate(s),
										},
										{
											label: t("table.publish"),
											icon: Rocket,
											hidden: s.status !== "draft",
											onSelect: () => setPending({ action: "publish", row: s }),
										},
										{
											label: t("table.archive"),
											icon: Archive,
											hidden: s.status === "archived",
											onSelect: () => setPending({ action: "archive", row: s }),
										},
										{
											label: t("table.restore"),
											icon: ArchiveRestore,
											hidden: s.status !== "archived" || s.runs > 0,
											onSelect: () =>
												setPending({ action: "unarchive", row: s }),
										},
										{
											label: t("table.delete"),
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
