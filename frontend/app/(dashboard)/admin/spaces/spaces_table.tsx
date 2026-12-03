"use client"

import {
	Archive,
	ArchiveRestore,
	LayoutDashboard,
	Settings,
	Trash2,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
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
import {
	archiveSpaceAdminAction,
	deleteSpaceAction,
	unarchiveSpaceAction,
} from "@/lib/space_admin_actions"
import { useFormatters } from "@/lib/use_formatters"

export interface SpaceTableRow {
	id: number
	name: string
	is_public: boolean
	created_at: string
	archived_at: string | null
	members: number
	/** owner first, e.g. "Name (Owner), Name" */
	admins: string
}

type Filter = "active" | "trash"
type Action = "archive" | "unarchive" | "delete"

export function SpacesTable({ data }: { data: SpaceTableRow[] }) {
	const t = useTranslations("admin.spaces.table")
	const { formatDateString } = useFormatters()
	const router = useRouter()
	const [query, setQuery] = useState("")
	const [filter, setFilter] = useState<Filter>("active")
	const [pending, setPending] = useState<{
		action: Action
		row: SpaceTableRow
	} | null>(null)
	const [typed, setTyped] = useState("")
	const [, startTransition] = useTransition()

	const rows = useMemo(() => {
		const q = query.trim().toLowerCase()
		return data.filter(
			s =>
				(filter === "trash"
					? s.archived_at !== null
					: s.archived_at === null) &&
				(!q ||
					s.name.toLowerCase().includes(q) ||
					s.admins.toLowerCase().includes(q))
		)
	}, [data, query, filter])

	function run(action: Action, row: SpaceTableRow) {
		startTransition(async () => {
			const call = {
				archive: archiveSpaceAdminAction,
				unarchive: unarchiveSpaceAction,
				delete: deleteSpaceAction,
			}[action]
			const { error } = await call(row.id)
			if (error) {
				toast.error(error.message)
				return
			}
			toast.success(
				{
					archive: t("toast.archive"),
					unarchive: t("toast.unarchive"),
					delete: t("toast.delete"),
				}[action]
			)
			setPending(null)
			router.refresh()
		})
	}

	return (
		<DataTableCard
			title={t("title")}
			search={{
				value: query,
				onChange: setQuery,
				placeholder: t("search.placeholder"),
				label: t("search.label"),
			}}
			toolbar={
				<NativeSelect
					aria-label={t("filterLabel")}
					value={filter}
					onChange={e => setFilter(e.target.value as Filter)}
				>
					<NativeSelectOption value="active">{t("active")}</NativeSelectOption>
					<NativeSelectOption value="trash">{t("trash")}</NativeSelectOption>
				</NativeSelect>
			}
			isEmpty={rows.length === 0}
			empty={filter === "trash" ? t("emptyTrash") : t("empty")}
			overlays={
				<>
					<SimpleAlertDialog
						open={pending !== null && pending.action !== "delete"}
						onOpenChange={o => !o && setPending(null)}
						title={
							pending?.action === "unarchive"
								? t("restoreConfirm.title")
								: t("archiveConfirm.title")
						}
						description={
							pending
								? pending.action === "unarchive"
									? t("restoreConfirm.description", { name: pending.row.name })
									: t("archiveConfirm.description", { name: pending.row.name })
								: null
						}
						cancel={t("cancel")}
						destructive={pending?.action !== "unarchive"}
						confirm={
							pending?.action === "unarchive"
								? t("restoreConfirm.confirm")
								: t("archiveConfirm.confirm")
						}
						onConfirm={() => {
							if (pending) run(pending.action, pending.row)
						}}
					/>
					<SimpleDialog
						open={pending?.action === "delete"}
						onOpenChange={o => !o && setPending(null)}
						title={t("deleteDialog.title")}
						description={
							pending
								? t("deleteDialog.description", { name: pending.row.name })
								: null
						}
					>
						<form
							className="flex flex-col gap-3"
							onSubmit={e => {
								e.preventDefault()
								if (pending && typed === pending.row.name) {
									run("delete", pending.row)
								}
							}}
						>
							<div className="flex flex-col gap-1.5">
								<Label htmlFor="delete-space-name">
									{t("deleteDialog.typeToConfirm", {
										name: pending?.row.name ?? "",
									})}
								</Label>
								<Input
									id="delete-space-name"
									value={typed}
									autoComplete="off"
									onChange={e => setTyped(e.target.value)}
								/>
							</div>
							<Button
								type="submit"
								variant="destructive"
								disabled={!pending || typed !== pending.row.name}
							>
								{t("deleteDialog.submit")}
							</Button>
						</form>
					</SimpleDialog>
				</>
			}
		>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>{t("columns.name")}</TableHead>
						<TableHead className="text-right">{t("columns.members")}</TableHead>
						<TableHead>{t("columns.admins")}</TableHead>
						<TableHead>{t("columns.created")}</TableHead>
						<TableHead>{t("columns.status")}</TableHead>
						<TableHead className="w-10" />
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map(s => (
						<TableRow key={s.id}>
							<TableCell className="font-medium">
								{s.name}
								{s.is_public && (
									<Badge variant="secondary" className="ml-2">
										{t("public")}
									</Badge>
								)}
							</TableCell>
							<TableCell className="text-right tabular-nums">
								{s.is_public ? t("everyoneWithoutSpace") : s.members}
							</TableCell>
							<TableCell>{s.admins || "–"}</TableCell>
							<TableCell className="whitespace-nowrap">
								{formatDateString(s.created_at)}
							</TableCell>
							<TableCell>
								{s.archived_at ? (
									<Badge variant="outline">
										{t("trashSince", { date: formatDateString(s.archived_at) })}
									</Badge>
								) : (
									t("statusActive")
								)}
							</TableCell>
							<TableCell>
								{s.is_public ? null : (
									<RowActions
										items={[
											{
												label: t("actions.dashboard"),
												icon: LayoutDashboard,
												href: `/space/${s.id}`,
											},
											{
												label: t("actions.settings"),
												icon: Settings,
												href: `/space/${s.id}/settings`,
											},
											{
												label: t("actions.archive"),
												icon: Archive,
												hidden: s.archived_at !== null,
												separatorBefore: true,
												onSelect: () =>
													setPending({ action: "archive", row: s }),
											},
											{
												label: t("actions.restore"),
												icon: ArchiveRestore,
												hidden: s.archived_at === null,
												separatorBefore: true,
												onSelect: () =>
													setPending({ action: "unarchive", row: s }),
											},
											{
												label: t("actions.delete"),
												icon: Trash2,
												destructive: true,
												hidden: s.archived_at === null,
												onSelect: () => {
													setTyped("")
													setPending({ action: "delete", row: s })
												},
											},
										]}
									/>
								)}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</DataTableCard>
	)
}
