"use client"

import {
	type ColumnDef,
	flexRender,
	getCoreRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	type SortingState,
	useReactTable,
} from "@tanstack/react-table"
import {
	ArrowLeft,
	ArrowRight,
	ArrowUpDown,
	Ban,
	Edit,
	FolderIcon,
	KeyRound,
	Plus,
	ShieldCheck,
	ShieldOff,
	Trash2,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"
import { DataTableCard } from "@/components/data_table_card"
import { RowActions } from "@/components/row_actions"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import SimpleDialog from "@/components/simple_dialog"
import Tooltip from "@/components/tooltip"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
import type { UserOverview } from "@/database/custom_types"
import {
	banUser,
	changePassword,
	deleteUser,
	newUser,
	setAdminRole,
	unbanUser,
	updateUser,
} from "@/lib/admin_actions"
import { getTimeBetweenDates, relativeDateString } from "@/lib/util"
import { BanForm, ChangePasswordForm, EditUserForm } from "./forms"
import { NewUserDialog } from "./new_user_dialog"

interface AdminUsersTableProps {
	data: UserOverview[]
	/** the logged-in admin; cannot revoke their own admin role */
	currentUserId: string | null
}

type DialogState = {
	kind:
		| "edit"
		| "password"
		| "ban"
		| "unban"
		| "grantAdmin"
		| "revokeAdmin"
		| "delete"
	user: UserOverview & { id: string }
}

const rolesDisplay = {
	admin: "Administrator",
	teacher: "Lehrer",
}

/** columns hidden below 2xl (less important); applied to head and cells */
const HIDE_BELOW_LG = new Set([
	"banned_until",
	"position_count",
	"transaction_count",
])
const hideClass = (id: string) =>
	HIDE_BELOW_LG.has(id) ? "hidden 2xl:table-cell" : undefined

// Helper function to format date
const formatDate = (dateString: string) => {
	const date = new Date(dateString)
	return new Intl.DateTimeFormat("de-DE", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	}).format(date)
}

const displayName = (u: UserOverview) => u.user_name || u.email || "–"

export function AdminUsersTable({ data, currentUserId }: AdminUsersTableProps) {
	const [sorting, setSorting] = React.useState<SortingState>([])
	const [query, setQuery] = React.useState("")
	const [dialog, setDialog] = React.useState<DialogState | null>(null)
	const [pending, startTransition] = React.useTransition()
	const router = useRouter()

	/** refresh only after the action succeeded; otherwise toast its error */
	function run(
		action: () => Promise<{ error?: { message: string } | null }>,
		success: string
	) {
		startTransition(async () => {
			const { error } = await action()
			if (error) {
				toast.error(error.message)
				return
			}
			toast.success(success)
			router.refresh()
		})
	}

	const columns: ColumnDef<UserOverview>[] = [
		{
			id: "id",
			accessorKey: "id",
			enableHiding: true,
		},
		{
			accessorKey: "user_name",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					Name
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const userName = row.getValue("user_name") as string | null
				return (
					<div className="flex max-w-40 items-center gap-1.5">
						<span className="truncate" title={userName ?? undefined}>
							{userName ?? "-"}
						</span>
						{row.original.banned_until ? (
							<Badge variant="destructive" className="shrink-0">
								Gesperrt
							</Badge>
						) : null}
					</div>
				)
			},
		},
		{
			accessorKey: "email",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					E-Mail
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const email = row.getValue("email") as string
				return (
					<div
						className="max-w-48 truncate font-mono text-sm xl:max-w-60"
						title={email}
					>
						{email}
					</div>
				)
			},
		},
		{
			accessorKey: "created_at",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					Erstellt
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const created = row.getValue("created_at") as string
				return (
					<div className="flex flex-row gap-2">
						<span className="whitespace-nowrap">{formatDate(created)}</span>
						<span className="hidden text-muted-foreground font-normal 2xl:inline">
							{relativeDateString(new Date(created), "never")}
						</span>
					</div>
				)
			},
		},
		{
			accessorKey: "banned_until",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					Gesperrt
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const bannedUntil = row.getValue("banned_until") as string | null
				if (!bannedUntil) {
					return (
						<div className="flex flex-row gap-2">
							<span>-</span>
						</div>
					)
				}
				return (
					<div className="flex flex-row gap-2">
						<span>{formatDate(bannedUntil)}</span>
						<span className="text-muted-foreground font-normal">
							{getTimeBetweenDates(new Date(), new Date(bannedUntil))} Tage
						</span>
					</div>
				)
			},
		},
		{
			accessorKey: "depot_count",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					Depots
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const count = row.getValue("depot_count") as number
				const userId = row.getValue("id") as string
				return (
					<Link
						href={`/admin/depots?user_id=${userId}`}
						className="text-center"
					>
						{count}
					</Link>
				)
			},
		},
		{
			accessorKey: "position_count",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					Positionen
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const count = row.getValue("position_count") as number
				return <div className="text-center">{count}</div>
			},
		},
		{
			accessorKey: "transaction_count",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					Transaktionen
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const count = row.getValue("transaction_count") as number
				return <div className="text-center">{count}</div>
			},
		},
		{
			accessorKey: "user_roles",
			header: "Rollen",
			cell: ({ row }) => {
				const roles = row.original.user_roles
				const grantedAt = row.original.role_granted_at

				if (!roles || roles.length === 0) {
					return "-"
				}

				return (
					<div className="flex gap-1">
						{roles.map((role, index) => {
							const granted = grantedAt?.[index]

							const badge = (
								<Badge variant="secondary" className="whitespace-nowrap">
									{(rolesDisplay as Record<string, string>)[role as string]}
								</Badge>
							)
							if (!granted) {
								return badge
							}
							return (
								<Tooltip
									key={role}
									name={`Erteilt: ${relativeDateString(new Date(granted), "necessary")}`}
								>
									{badge}
								</Tooltip>
							)
						})}
					</div>
				)
			},
		},
		{
			id: "actions",
			enableHiding: false,
			cell: ({ row }) => {
				const u = row.original
				const uid = u.id
				if (!uid) return null
				const isAdmin = u.user_roles?.includes("admin") ?? false
				const open = (kind: DialogState["kind"]) => () =>
					setDialog({ kind, user: { ...u, id: uid } })
				return (
					<RowActions
						label={`Aktionen für ${displayName(u)}`}
						items={[
							{ label: "Bearbeiten", icon: Edit, onSelect: open("edit") },
							{
								label: "Depots anzeigen",
								icon: FolderIcon,
								href: `/admin/depots?user_id=${uid}`,
							},
							{
								label: "Passwort ändern",
								icon: KeyRound,
								onSelect: open("password"),
							},
							u.banned_until
								? {
										label: "Entsperren",
										icon: Ban,
										onSelect: open("unban"),
										separatorBefore: true,
									}
								: {
										label: "Sperren",
										icon: Ban,
										onSelect: open("ban"),
										separatorBefore: true,
									},
							isAdmin
								? {
										label: "Admin-Rechte entziehen",
										icon: ShieldOff,
										onSelect: open("revokeAdmin"),
										hidden: uid === currentUserId,
									}
								: {
										label: "Admin-Rechte vergeben",
										icon: ShieldCheck,
										onSelect: open("grantAdmin"),
									},
							{
								label: "Löschen",
								icon: Trash2,
								destructive: true,
								onSelect: open("delete"),
								separatorBefore: true,
								hidden: uid === currentUserId,
							},
						]}
					/>
				)
			},
		},
	]

	const table = useReactTable({
		data,
		columns,
		onSortingChange: setSorting,
		onGlobalFilterChange: setQuery,
		globalFilterFn: (row, _columnId, value: string) => {
			const q = value.trim().toLowerCase()
			return (
				!q ||
				(row.original.email ?? "").toLowerCase().includes(q) ||
				(row.original.user_name ?? "").toLowerCase().includes(q)
			)
		},
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		state: {
			sorting,
			globalFilter: query,
			columnVisibility: { id: false },
		},
	})

	const rows = table.getRowModel().rows
	const target = dialog?.user
	const targetName = target ? displayName(target) : ""
	const close = () => setDialog(null)

	return (
		<DataTableCard
			title="Nutzer"
			search={{
				value: query,
				onChange: setQuery,
				placeholder: "Name oder E-Mail suchen",
				label: "Nutzer suchen",
			}}
			action={
				<NewUserDialog
					onSubmit={d =>
						run(() => newUser(d), `${d.user_name || d.email} wurde angelegt`)
					}
					trigger={
						<Button>
							<Plus data-icon="inline-start" />
							Nutzer anlegen
						</Button>
					}
				/>
			}
			isEmpty={rows.length === 0}
			empty="Keine Benutzer gefunden."
			footer={
				table.getPageCount() > 1 ? (
					<ButtonGroup className="justify-end self-end">
						<Tooltip name="Vorherige Seite">
							<Button
								onClick={() => table.previousPage()}
								disabled={!table.getCanPreviousPage()}
								variant="outline"
								size="icon"
							>
								<ArrowLeft aria-label="Vorherige Seite" />
							</Button>
						</Tooltip>
						<Tooltip name="Nächste Seite">
							<Button
								onClick={() => table.nextPage()}
								disabled={!table.getCanNextPage()}
								variant="outline"
								size="icon"
							>
								<ArrowRight aria-label="Nächste Seite" />
							</Button>
						</Tooltip>
					</ButtonGroup>
				) : null
			}
			overlays={
				<>
					<SimpleDialog
						open={dialog?.kind === "edit"}
						onOpenChange={o => !o && close()}
						title="Bearbeiten"
						description={`Name und E-Mail von ${targetName} ändern.`}
					>
						{dialog?.kind === "edit" && target && (
							<EditUserForm
								user_id={target.id}
								defaultValues={{
									user_name: target.user_name ?? "",
									email: target.email ?? "",
								}}
								pending={pending}
								onSubmit={(id, d) => {
									close()
									run(() => updateUser(id, d), "Änderungen gespeichert")
								}}
							/>
						)}
					</SimpleDialog>
					<SimpleDialog
						open={dialog?.kind === "password"}
						onOpenChange={o => !o && close()}
						title="Passwort ändern"
						description={`Neues Passwort für ${targetName} festlegen.`}
					>
						{dialog?.kind === "password" && target && (
							<ChangePasswordForm
								user_id={target.id}
								pending={pending}
								onSubmit={(id, password) => {
									close()
									run(() => changePassword(id, password), "Passwort geändert")
								}}
							/>
						)}
					</SimpleDialog>
					<SimpleDialog
						open={dialog?.kind === "ban"}
						onOpenChange={o => !o && close()}
						title="Sperren"
						description={`${targetName} für eine bestimmte Zeit von der Plattform sperren.`}
					>
						{dialog?.kind === "ban" && target && (
							<BanForm
								user_id={target.id}
								pending={pending}
								onSubmit={(id, days) => {
									close()
									run(
										// GoTrue expects a duration with unit
										() => banUser(id, `${days * 24}h`),
										`${targetName} wurde gesperrt`
									)
								}}
							/>
						)}
					</SimpleDialog>
					<SimpleAlertDialog
						open={dialog?.kind === "unban"}
						onOpenChange={o => !o && close()}
						title="Nutzer entsperren"
						description={`${targetName} kann sich danach wieder anmelden.`}
						cancel="Abbrechen"
						confirm="Entsperren"
						onConfirm={() =>
							target &&
							run(() => unbanUser(target.id), `${targetName} wurde entsperrt`)
						}
					/>
					<SimpleAlertDialog
						open={dialog?.kind === "grantAdmin"}
						onOpenChange={o => !o && close()}
						title="Admin-Rechte vergeben"
						description={`${targetName} erhält vollen Zugriff auf den Admin-Bereich.`}
						cancel="Abbrechen"
						confirm="Vergeben"
						onConfirm={() =>
							target &&
							run(
								() => setAdminRole(target.id, true),
								`${targetName} ist jetzt Admin`
							)
						}
					/>
					<SimpleAlertDialog
						open={dialog?.kind === "revokeAdmin"}
						onOpenChange={o => !o && close()}
						title="Admin-Rechte entziehen"
						description={`${targetName} verliert den Zugriff auf den Admin-Bereich.`}
						cancel="Abbrechen"
						confirm="Entziehen"
						destructive
						onConfirm={() =>
							target &&
							run(
								() => setAdminRole(target.id, false),
								`${targetName} ist kein Admin mehr`
							)
						}
					/>
					<SimpleAlertDialog
						open={dialog?.kind === "delete"}
						onOpenChange={o => !o && close()}
						title="Nutzer löschen"
						description={`${targetName} und alle zugehörigen Daten werden unwiderruflich gelöscht.`}
						cancel="Abbrechen"
						confirm="Löschen"
						destructive
						onConfirm={() =>
							target &&
							run(() => deleteUser(target.id), `${targetName} wurde gelöscht`)
						}
					/>
				</>
			}
		>
			<Table>
				<TableHeader>
					{table.getHeaderGroups().map(headerGroup => (
						<TableRow key={headerGroup.id}>
							{headerGroup.headers.map(header => (
								<TableHead
									key={header.id}
									className={hideClass(header.column.id)}
								>
									{header.isPlaceholder
										? null
										: flexRender(
												header.column.columnDef.header,
												header.getContext()
											)}
								</TableHead>
							))}
						</TableRow>
					))}
				</TableHeader>
				<TableBody>
					{rows.map(row => (
						<TableRow key={row.id}>
							{row.getVisibleCells().map(cell => (
								<TableCell key={cell.id} className={hideClass(cell.column.id)}>
									{flexRender(cell.column.columnDef.cell, cell.getContext())}
								</TableCell>
							))}
						</TableRow>
					))}
				</TableBody>
			</Table>
		</DataTableCard>
	)
}
