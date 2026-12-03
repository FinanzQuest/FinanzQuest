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
import { useTranslations } from "next-intl"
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
import { useFormatters } from "@/lib/use_formatters"
import { getTimeBetweenDates } from "@/lib/util"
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

/** columns hidden below 2xl (less important); applied to head and cells */
const HIDE_BELOW_LG = new Set([
	"banned_until",
	"position_count",
	"transaction_count",
])
const hideClass = (id: string) =>
	HIDE_BELOW_LG.has(id) ? "hidden 2xl:table-cell" : undefined

const displayName = (u: UserOverview) => u.user_name || u.email || "–"

export function AdminUsersTable({ data, currentUserId }: AdminUsersTableProps) {
	const t = useTranslations("admin.users")
	const { dateFormat, relativeDateString } = useFormatters()
	const formatDate = (dateString: string) =>
		dateFormat.format(new Date(dateString))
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
					{t("columns.name")}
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
								{t("banned")}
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
					{t("columns.email")}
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
					{t("columns.created")}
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
					{t("columns.banned")}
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
							{t("days", {
								count:
									getTimeBetweenDates(new Date(), new Date(bannedUntil)) ?? 0,
							})}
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
					{t("columns.depots")}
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
					{t("columns.positions")}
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
					{t("columns.transactions")}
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
			header: t("columns.roles"),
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
									{role === "admin" || role === "teacher"
										? t(`roles.${role}`)
										: role}
								</Badge>
							)
							if (!granted) {
								return badge
							}
							return (
								<Tooltip
									key={role}
									name={t("grantedAt", {
										when: relativeDateString(new Date(granted), "necessary"),
									})}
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
						label={t("actionsFor", { name: displayName(u) })}
						items={[
							{ label: t("actions.edit"), icon: Edit, onSelect: open("edit") },
							{
								label: t("actions.viewDepots"),
								icon: FolderIcon,
								href: `/admin/depots?user_id=${uid}`,
							},
							{
								label: t("actions.changePassword"),
								icon: KeyRound,
								onSelect: open("password"),
							},
							u.banned_until
								? {
										label: t("actions.unban"),
										icon: Ban,
										onSelect: open("unban"),
										separatorBefore: true,
									}
								: {
										label: t("actions.ban"),
										icon: Ban,
										onSelect: open("ban"),
										separatorBefore: true,
									},
							isAdmin
								? {
										label: t("actions.revokeAdmin"),
										icon: ShieldOff,
										onSelect: open("revokeAdmin"),
										hidden: uid === currentUserId,
									}
								: {
										label: t("actions.grantAdmin"),
										icon: ShieldCheck,
										onSelect: open("grantAdmin"),
									},
							{
								label: t("actions.delete"),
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
			title={t("title")}
			search={{
				value: query,
				onChange: setQuery,
				placeholder: t("search.placeholder"),
				label: t("search.label"),
			}}
			action={
				<NewUserDialog
					onSubmit={d =>
						run(
							() => newUser(d),
							t("created", { name: d.user_name || d.email })
						)
					}
					trigger={
						<Button>
							<Plus data-icon="inline-start" />
							{t("create")}
						</Button>
					}
				/>
			}
			isEmpty={rows.length === 0}
			empty={t("empty")}
			footer={
				table.getPageCount() > 1 ? (
					<ButtonGroup className="justify-end self-end">
						<Tooltip name={t("previousPage")}>
							<Button
								onClick={() => table.previousPage()}
								disabled={!table.getCanPreviousPage()}
								variant="outline"
								size="icon"
							>
								<ArrowLeft aria-label={t("previousPage")} />
							</Button>
						</Tooltip>
						<Tooltip name={t("nextPage")}>
							<Button
								onClick={() => table.nextPage()}
								disabled={!table.getCanNextPage()}
								variant="outline"
								size="icon"
							>
								<ArrowRight aria-label={t("nextPage")} />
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
						title={t("edit.title")}
						description={t("edit.description", { name: targetName })}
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
									run(() => updateUser(id, d), t("edit.success"))
								}}
							/>
						)}
					</SimpleDialog>
					<SimpleDialog
						open={dialog?.kind === "password"}
						onOpenChange={o => !o && close()}
						title={t("password.title")}
						description={t("password.description", { name: targetName })}
					>
						{dialog?.kind === "password" && target && (
							<ChangePasswordForm
								user_id={target.id}
								pending={pending}
								onSubmit={(id, password) => {
									close()
									run(() => changePassword(id, password), t("password.success"))
								}}
							/>
						)}
					</SimpleDialog>
					<SimpleDialog
						open={dialog?.kind === "ban"}
						onOpenChange={o => !o && close()}
						title={t("ban.title")}
						description={t("ban.description", { name: targetName })}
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
										t("ban.success", { name: targetName })
									)
								}}
							/>
						)}
					</SimpleDialog>
					<SimpleAlertDialog
						open={dialog?.kind === "unban"}
						onOpenChange={o => !o && close()}
						title={t("unban.title")}
						description={t("unban.description", { name: targetName })}
						cancel={t("unban.cancel")}
						confirm={t("unban.confirm")}
						onConfirm={() =>
							target &&
							run(
								() => unbanUser(target.id),
								t("unban.success", { name: targetName })
							)
						}
					/>
					<SimpleAlertDialog
						open={dialog?.kind === "grantAdmin"}
						onOpenChange={o => !o && close()}
						title={t("grantAdmin.title")}
						description={t("grantAdmin.description", { name: targetName })}
						cancel={t("grantAdmin.cancel")}
						confirm={t("grantAdmin.confirm")}
						onConfirm={() =>
							target &&
							run(
								() => setAdminRole(target.id, true),
								t("grantAdmin.success", { name: targetName })
							)
						}
					/>
					<SimpleAlertDialog
						open={dialog?.kind === "revokeAdmin"}
						onOpenChange={o => !o && close()}
						title={t("revokeAdmin.title")}
						description={t("revokeAdmin.description", { name: targetName })}
						cancel={t("revokeAdmin.cancel")}
						confirm={t("revokeAdmin.confirm")}
						destructive
						onConfirm={() =>
							target &&
							run(
								() => setAdminRole(target.id, false),
								t("revokeAdmin.success", { name: targetName })
							)
						}
					/>
					<SimpleAlertDialog
						open={dialog?.kind === "delete"}
						onOpenChange={o => !o && close()}
						title={t("delete.title")}
						description={t("delete.description", { name: targetName })}
						cancel={t("delete.cancel")}
						confirm={t("delete.confirm")}
						destructive
						onConfirm={() =>
							target &&
							run(
								() => deleteUser(target.id),
								t("delete.success", { name: targetName })
							)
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
