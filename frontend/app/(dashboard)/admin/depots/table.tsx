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
	ArrowLeftRight,
	ArrowRight,
	ArrowUpDown,
	Edit,
	HandCoins,
	PiggyBank,
	Trash2,
	Vault,
	Wallet,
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
import type { DepotOverview } from "@/database/custom_types"
import { useFormatters } from "@/lib/use_formatters"
import {
	changeBudget,
	deleteDepot,
	grantReward,
	renameDepot,
} from "@/lib/admin_actions"
import { BudgetForm, RenameForm, RewardForm } from "./forms"

interface DepotTableProps {
	data: DepotOverview[]
}

type DialogState = {
	kind: "rename" | "budget" | "reward" | "delete"
	depot: DepotOverview & { id: number }
}

const depotName = (d: DepotOverview) => d.name || `#${d.id}`

export function DepotTable({ data }: DepotTableProps) {
	const t = useTranslations("admin.depots.table")
	const { currencyFormat } = useFormatters()
	const formatCurrency = (value: number | null) =>
		value === null ? "-" : currencyFormat.format(value)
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

	const columns: ColumnDef<DepotOverview>[] = [
		{
			accessorKey: "id",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					{t("columns.depot")}
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const id = row.getValue("id") as number
				return (
					<Link href={`/?inspect_depot=${id}`} className="flex flex-col">
						<span>{row.original.name}</span>
						<span className="font-mono text-xs text-muted-foreground">
							#{id}
						</span>
					</Link>
				)
			},
		},
		{
			accessorKey: "cash",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					{t("columns.cash")}
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const cash = row.getValue("cash") as number | null
				return <div className="number">{formatCurrency(cash)}</div>
			},
		},
		{
			accessorKey: "cash_start",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					{t("columns.cashStart")}
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const depotId = row.original.id
				const cashStart = row.getValue("cash_start") as number | null
				return (
					<Link
						href={`/transactions?inspect_depot=${depotId}`}
						className="number"
					>
						{formatCurrency(cashStart)}
					</Link>
				)
			},
		},
		{
			accessorKey: "monthly_budget",
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="px-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					{t("columns.monthlyBudget")}
					<ArrowUpDown />
				</Button>
			),
			cell: ({ row }) => {
				const monthlyBudget = row.getValue("monthly_budget") as number | null
				return <div className="number">{formatCurrency(monthlyBudget)}</div>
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
				const count = row.getValue("position_count") as number | null
				return <div className="text-center">{count ?? 0}</div>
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
				const count = row.getValue("transaction_count") as number | null
				return (
					<Link
						href={`/transactions?inspect_depot=${row.original.id}`}
						className="text-center"
					>
						{count ?? 0}
					</Link>
				)
			},
		},
		{
			accessorKey: "user_names",
			header: t("columns.users"),
			cell: ({ row }) => {
				const userNames = row.original.user_names
				const userIds = row.original.user_ids

				if (
					!userNames ||
					userNames.length === 0 ||
					!userIds ||
					userIds.length === 0
				) {
					return <span className="text-muted-foreground">-</span>
				}

				return (
					<div className="flex gap-1 flex-wrap">
						{userNames.map((name, i) => {
							const userId = userIds[i]
							return (
								<Badge key={userId} variant="secondary">
									{name}
								</Badge>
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
				const d = row.original
				const depotId = d.id
				if (depotId === null) return null
				const open = (kind: DialogState["kind"]) => () =>
					setDialog({ kind, depot: { ...d, id: depotId } })
				return (
					<RowActions
						label={t("actionsFor", { name: depotName(d) })}
						items={[
							{
								label: t("actions.view"),
								icon: Vault,
								href: `/?inspect_depot=${depotId}`,
							},
							{
								label: t("actions.transactions"),
								icon: ArrowLeftRight,
								href: `/transactions?inspect_depot=${depotId}`,
							},
							{
								label: t("actions.savingsPlan"),
								icon: PiggyBank,
								href: `/savings_plan?inspect_depot=${depotId}`,
							},
							{
								label: t("actions.rename"),
								icon: Edit,
								onSelect: open("rename"),
								separatorBefore: true,
							},
							{
								label: t("actions.budget"),
								icon: Wallet,
								onSelect: open("budget"),
							},
							{
								label: t("actions.reward"),
								icon: HandCoins,
								onSelect: open("reward"),
							},
							{
								label: t("actions.delete"),
								icon: Trash2,
								destructive: true,
								onSelect: open("delete"),
								separatorBefore: true,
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
			const d = row.original
			return (
				!q ||
				(d.name ?? "").toLowerCase().includes(q) ||
				String(d.id ?? "").includes(q) ||
				(d.user_names ?? []).some(n => n.toLowerCase().includes(q))
			)
		},
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		state: { sorting, globalFilter: query },
	})

	const rows = table.getRowModel().rows
	const target = dialog?.depot
	const targetName = target ? depotName(target) : ""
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
						open={dialog?.kind === "rename"}
						onOpenChange={o => !o && close()}
						title={t("rename.title")}
						description={t("rename.description", { name: targetName })}
					>
						{dialog?.kind === "rename" && target && (
							<RenameForm
								defaultValue={target.name ?? ""}
								pending={pending}
								onSubmit={name => {
									close()
									run(() => renameDepot(target.id, name), t("rename.success"))
								}}
							/>
						)}
					</SimpleDialog>
					<SimpleDialog
						open={dialog?.kind === "budget"}
						onOpenChange={o => !o && close()}
						title={t("budget.title")}
						description={t("budget.description", { name: targetName })}
					>
						{dialog?.kind === "budget" && target && (
							<BudgetForm
								defaultValue={target.monthly_budget ?? 0}
								pending={pending}
								onSubmit={budget => {
									close()
									run(
										() => changeBudget(target.id, budget),
										t("budget.success")
									)
								}}
							/>
						)}
					</SimpleDialog>
					<SimpleDialog
						open={dialog?.kind === "reward"}
						onOpenChange={o => !o && close()}
						title={t("reward.title")}
						description={t("reward.description", { name: targetName })}
					>
						{dialog?.kind === "reward" && target && (
							<RewardForm
								onSubmit={amount => {
									close()
									run(() => grantReward(target.id, amount), t("reward.success"))
								}}
							/>
						)}
					</SimpleDialog>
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
								() => deleteDepot(target.id),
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
								<TableHead key={header.id}>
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
								<TableCell key={cell.id}>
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
