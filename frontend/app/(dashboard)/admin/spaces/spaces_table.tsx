"use client"

import {
	Archive,
	ArchiveRestore,
	LayoutDashboard,
	Settings,
	Trash2,
} from "lucide-react"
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
import {
	archiveSpaceAdminAction,
	deleteSpaceAction,
	unarchiveSpaceAction,
} from "@/lib/space_admin_actions"
import { formatDateString } from "@/lib/util"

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
					archive: "In den Papierkorb verschoben.",
					unarchive: "Space wiederhergestellt.",
					delete: "Space endgültig gelöscht.",
				}[action]
			)
			setPending(null)
			router.refresh()
		})
	}

	return (
		<DataTableCard
			title="Alle Spaces"
			search={{
				value: query,
				onChange: setQuery,
				placeholder: "Name oder Admin suchen",
				label: "Spaces suchen",
			}}
			toolbar={
				<NativeSelect
					aria-label="Spaces filtern"
					value={filter}
					onChange={e => setFilter(e.target.value as Filter)}
				>
					<NativeSelectOption value="active">Aktiv</NativeSelectOption>
					<NativeSelectOption value="trash">Papierkorb</NativeSelectOption>
				</NativeSelect>
			}
			isEmpty={rows.length === 0}
			empty={
				filter === "trash"
					? "Der Papierkorb ist leer."
					: "Keine Spaces gefunden."
			}
			overlays={
				<>
					<SimpleAlertDialog
						open={pending !== null && pending.action !== "delete"}
						onOpenChange={o => !o && setPending(null)}
						title={
							pending?.action === "unarchive"
								? "Space wiederherstellen?"
								: "In den Papierkorb verschieben?"
						}
						description={
							pending
								? pending.action === "unarchive"
									? `${pending.row.name} wird wieder aktiv.`
									: `${pending.row.name} wird archiviert und kann aus dem Papierkorb wiederhergestellt werden.`
								: null
						}
						cancel="Abbrechen"
						destructive={pending?.action !== "unarchive"}
						confirm={
							pending?.action === "unarchive"
								? "Wiederherstellen"
								: "Verschieben"
						}
						onConfirm={() => {
							if (pending) run(pending.action, pending.row)
						}}
					/>
					<SimpleDialog
						open={pending?.action === "delete"}
						onOpenChange={o => !o && setPending(null)}
						title="Space endgültig löschen?"
						description={
							pending
								? `${pending.row.name} und alle zugehörigen Daten werden unwiderruflich gelöscht. Das kann nicht rückgängig gemacht werden.`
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
									Zur Bestätigung den Namen eingeben: {pending?.row.name}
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
								Endgültig löschen
							</Button>
						</form>
					</SimpleDialog>
				</>
			}
		>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Name</TableHead>
						<TableHead className="text-right">Mitglieder</TableHead>
						<TableHead>Admins</TableHead>
						<TableHead>Erstellt</TableHead>
						<TableHead>Status</TableHead>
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
										Öffentlich
									</Badge>
								)}
							</TableCell>
							<TableCell className="text-right tabular-nums">
								{s.is_public ? "alle ohne Space" : s.members}
							</TableCell>
							<TableCell>{s.admins || "–"}</TableCell>
							<TableCell className="whitespace-nowrap">
								{formatDateString(s.created_at)}
							</TableCell>
							<TableCell>
								{s.archived_at ? (
									<Badge variant="outline">
										Papierkorb seit {formatDateString(s.archived_at)}
									</Badge>
								) : (
									"Aktiv"
								)}
							</TableCell>
							<TableCell>
								{s.is_public ? null : (
									<RowActions
										items={[
											{
												label: "Dashboard",
												icon: LayoutDashboard,
												href: `/space/${s.id}`,
											},
											{
												label: "Einstellungen",
												icon: Settings,
												href: `/space/${s.id}/settings`,
											},
											{
												label: "In den Papierkorb",
												icon: Archive,
												hidden: s.archived_at !== null,
												separatorBefore: true,
												onSelect: () =>
													setPending({ action: "archive", row: s }),
											},
											{
												label: "Wiederherstellen",
												icon: ArchiveRestore,
												hidden: s.archived_at === null,
												separatorBefore: true,
												onSelect: () =>
													setPending({ action: "unarchive", row: s }),
											},
											{
												label: "Endgültig löschen",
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
