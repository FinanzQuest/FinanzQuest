import { MoveRight } from "lucide-react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { getLocale, getTranslations } from "next-intl/server"
import { ErrorCard } from "@/components/cards/cards"
import { PositionRow } from "@/components/displays/position_list"
import URLIcon from "@/components/icon"
import { PageShell } from "@/components/page_shell"
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card"
import type {
	PositionSummary,
	SearchParams,
	Transaction,
} from "@/database/custom_types"
import type { Locale } from "@/i18n/locales"
import { getServerClient, getUser } from "@/lib/auth"
import { getCurrencyFormats } from "@/lib/cash_display_string"
import { getDepotIdWithInspect } from "@/lib/get_depot_id"
import { getStockPagePath } from "@/lib/get_stock_path"
import { getIconURL } from "@/lib/icon_url"
import { getServerFormatters } from "@/lib/server_formatters"
import { parseDate, toISODateOnly } from "@/lib/util"
import { cn } from "@/lib/utils"

type TransactionWithAssetPosition = Transaction & PositionSummary

export default async function Page(props: {
	searchParams: Promise<SearchParams>
}) {
	const searchParams = await props.searchParams
	const t = await getTranslations("trade.transactions")
	const { depotId, error: depotIdError } =
		await getDepotIdWithInspect(searchParams)
	if (depotIdError) {
		return <ErrorCard error={depotIdError} />
	}
	const { depot, transactions, error } = await dataFetcher(depotId)

	if (error || !depot || !transactions) {
		return <ErrorCard error={error || new Error("Error fetching Data")} />
	}

	const groupedTransactions = groupTransactionsPerDay(transactions)

	return (
		<PageShell>
			<h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
			{groupedTransactions.length === 0 && (
				<p className="text-sm text-muted-foreground">{t("empty")}</p>
			)}
			{groupedTransactions.map(group => (
				<TransactionGroup key={group.day} {...group} />
			))}
		</PageShell>
	)
}

type GroupedTransactions<T extends object> = {
	day: string
	transactions: (Transaction & T)[]
}

function groupTransactionsPerDay<T extends object>(
	transactions: (Transaction & T)[]
) {
	// Assumes transactions are sorted by timestamp in descending order
	const groupedTransactions: GroupedTransactions<T>[] = []
	let currentDay = ""
	let currentDayTransactions: (Transaction & T)[] = []

	for (const transaction of transactions) {
		const date = new Date(transaction.tstamp)
		const key = toISODateOnly(date)

		if (currentDay !== key) {
			if (currentDayTransactions.length > 0) {
				groupedTransactions.push({
					day: currentDay,
					transactions: currentDayTransactions,
				})
			}
			currentDay = key
			currentDayTransactions = []
		}

		currentDayTransactions.push(transaction)
	}

	if (currentDayTransactions.length > 0) {
		groupedTransactions.push({
			day: currentDay,
			transactions: currentDayTransactions,
		})
	}

	return groupedTransactions
}

async function TransactionGroup({
	day,
	transactions,
}: GroupedTransactions<PositionSummary>) {
	const t = await getTranslations("trade.transactions")
	const { toAbsoluteTimeString, relativeDateString } =
		await getServerFormatters()
	const date = parseDate(day)
	return (
		<div className="overflow-hidden flex flex-col gap-3">
			<div className="flex flex-row gap-2">
				<span className="font-semibold">
					{date ? toAbsoluteTimeString(date) : ""}
				</span>
				<span className="text-sm text-muted-foreground align-bottom">
					{date ? relativeDateString(date, "never") : t("noDate")}
				</span>
			</div>
			<div className="flex flex-col border rounded-2xl overflow-hidden divide-y divide-border/50">
				{transactions.map(transaction => (
					<TransactionItem key={transaction.id} transaction={transaction} />
				))}
			</div>
		</div>
	)
}

async function Description({
	transaction,
}: {
	transaction: TransactionWithAssetPosition
}) {
	const t = await getTranslations("trade.transactions")
	const { sharesFormat } = await getServerFormatters()
	const { currencyFormatFixedLength } = getCurrencyFormats(
		(await getLocale()) as Locale
	)
	const buy = transaction.amount > 0
	const worth =
		Math.abs(transaction.amount * (transaction.price ?? 0)) +
		transaction.commission * (buy ? 1 : -1)
	const iconURL =
		transaction.symbol && transaction.asset_type
			? getIconURL(transaction.symbol, transaction.asset_type, 32)
			: null

	return (
		<div
			className={cn(
				buy ? "flex-row" : "flex-row-reverse",
				"flex flex-wrap items-center gap-x-3 gap-y-1"
			)}
		>
			<HoverCard>
				<HoverCardTrigger>
					<span className="number tabular-nums bg-background border border-border/70 px-2 rounded-lg cursor-pointer">
						{currencyFormatFixedLength.format(Math.abs(worth))}
					</span>
				</HoverCardTrigger>
				<HoverCardContent className="w-fit rounded-lg overflow-hidden">
					<div className="flex flex-row gap-2">
						<span className="number tabular-nums">
							{currencyFormatFixedLength.format(
								Math.abs(transaction.amount * (transaction.price ?? 0))
							)}
						</span>
						<span>{buy ? "+" : "-"}</span>
						<span className="number tabular-nums">
							{currencyFormatFixedLength.format(
								Math.abs(transaction.commission)
							)}
						</span>
						<span className="text-muted-foreground">{t("fees")}</span>
					</div>
				</HoverCardContent>
			</HoverCard>
			<MoveRight className="stroke-muted-foreground" />
			<HoverCard>
				<HoverCardTrigger
					render={
						<Link
							href={getStockPagePath(transaction.asset_id)}
							className="cursor-pointer flex flex-row gap-2 bg-background border border-border/70 rounded-lg px-2"
						>
							<URLIcon
								className="h-[0.8lh] aspect-square w-auto self-center rounded"
								size={32}
								iconURL={iconURL}
							/>
							{transaction.symbol}
							<span className="number tabular-nums text-muted-foreground">
								×{sharesFormat.format(Math.abs(transaction.amount))}
							</span>
						</Link>
					}
				/>
				<HoverCardContent className="p-0 overflow-hidden w-[min(40rem,90vw)]">
					<PositionRow
						className="border-none rounded-none"
						position={transaction}
					/>
				</HoverCardContent>
			</HoverCard>
		</div>
	)
}

async function TransactionItem({
	transaction,
}: {
	transaction: TransactionWithAssetPosition
}) {
	const t = await getTranslations("trade.transactions")
	const { toTimeString } = await getServerFormatters()
	const buy = transaction.amount > 0
	const is_savings_plan = transaction.type === "savings_plan"

	const bg = (() => {
		if (is_savings_plan) return "bg-overlay-1"

		return buy ? "bg-loss" : "bg-win"
	})()

	const date = new Date(transaction.tstamp)

	return (
		<div className="px-4 py-3 flex flex-row items-center gap-3 hover:bg-muted/40">
			<span
				className={cn(bg, "inline-block w-1 shrink-0 self-stretch rounded-xl")}
			/>
			<div className="flex flex-col gap-1.5 min-w-0 grow">
				<span className="text-xs text-muted-foreground">
					{is_savings_plan ? t("savingsPlan") : buy ? t("buy") : t("sell")}
					{" · "}
					{toTimeString(date)}
				</span>
				<span className="font-semibold text-md min-w-0 overflow-x-auto">
					<Description transaction={transaction} />
				</span>
			</div>
		</div>
	)
}

const dataFetcher = async (depotId?: number) => {
	const client = await getServerClient()
	const { user } = await getUser()
	if (!user) {
		redirect("/login")
	}

	if (depotId === undefined) {
		return { error: new Error("No depot found") }
	}

	const [
		{ data: depot, error: depotError },
		{ data: transactions, error: transactionsError },
	] = await Promise.all([
		client
			.schema("depots")
			.from("depots")
			.select("*")
			.eq("id", depotId)
			.limit(1)
			.maybeSingle(),
		client
			.schema("depots")
			.rpc("get_transactions_with_position", { p_depot_id: depotId })
			.limit(500),
	])

	if (depotError) {
		return { error: depotError }
	}
	if (!depot) {
		return { error: new Error("No depot found") }
	}
	if (transactionsError) {
		return { error: transactionsError }
	}

	return {
		depot,
		transactions: transactions as TransactionWithAssetPosition[],
	}
}
