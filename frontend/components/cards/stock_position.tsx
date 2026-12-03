"use client"

import { useTranslations } from "next-intl"
import { useMemo } from "react"
import { Button } from "@/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from "@/components/ui/card"
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { currencyFormat } from "@/lib/cash_display_string"
import {
	positionStats,
	type Trade,
	tradeKind,
	tradeTotal,
} from "@/lib/data/trades"
import { useFormatters } from "@/lib/use_formatters"
import { cn } from "@/lib/utils"

const COMPACT_COUNT = 4

interface Props {
	/** the active depot's ledger rows of this asset, oldest first */
	trades: Trade[]
	/** current price per share */
	price: number | null
	/** value of the whole depot (cash + positions) */
	depotValue: number
	className?: string
}

const plClass = (v: number) =>
	v > 0 ? "text-win" : v < 0 ? "text-loss" : "text-foreground"

function Stat({
	label,
	value,
	sub,
	valueClass,
}: {
	label: string
	value: string
	sub?: string
	valueClass?: string
}) {
	return (
		<div className="px-4 py-2 flex flex-col bg-muted rounded-xl min-w-0">
			<span className="text-muted-foreground text-sm">{label}</span>
			<span className={cn("text-xl number tabular-nums", valueClass)}>
				{value}
			</span>
			{sub && (
				<span className={cn("text-xs number tabular-nums", valueClass)}>
					{sub}
				</span>
			)}
		</div>
	)
}

export function StockPositionCard({
	trades,
	price,
	depotValue,
	className,
}: Props) {
	const t = useTranslations("asset.position")
	const { dayFormat, numberFormat, signedCurrencyFormat, signedPercentFormat } =
		useFormatters()
	const stats = useMemo(() => positionStats(trades), [trades])
	if (trades.length === 0) return null

	const value = price != null ? stats.shares * price : null
	const unrealized = value != null ? value - stats.invested : null
	const unrealizedPct =
		unrealized != null && stats.invested > 0
			? unrealized / stats.invested
			: null
	const share = value != null && depotValue > 0 ? value / depotValue : null
	const newestFirst = trades.toReversed()

	return (
		<Card className={cn(className)}>
			<CardHeader>
				<CardDescription>
					{stats.shares > 0 ? t("title") : t("titleClosed")}
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
					<Stat
						label={t("quantity")}
						value={numberFormat.format(stats.shares)}
					/>
					<Stat
						label={t("avgPrice")}
						value={
							stats.avgPrice != null
								? currencyFormat.format(stats.avgPrice)
								: "-"
						}
					/>
					<Stat
						label={t("invested")}
						value={currencyFormat.format(stats.invested)}
					/>
					<Stat
						label={t("currentValue")}
						value={value != null ? currencyFormat.format(value) : "-"}
					/>
					<Stat
						label={t("unrealized")}
						value={
							unrealized != null ? signedCurrencyFormat.format(unrealized) : "-"
						}
						sub={
							unrealizedPct != null
								? signedPercentFormat.format(unrealizedPct)
								: undefined
						}
						valueClass={unrealized != null ? plClass(unrealized) : undefined}
					/>
					<Stat
						label={t("realized")}
						value={signedCurrencyFormat.format(stats.realized)}
						valueClass={plClass(stats.realized)}
					/>
					<Stat
						label={t("portfolioShare")}
						value={
							share != null && stats.shares > 0
								? signedPercentFormat.format(share).replace("+", "")
								: "-"
						}
					/>
					<Stat
						label={t("firstBuy")}
						value={
							stats.firstBuy ? dayFormat.format(new Date(stats.firstBuy)) : "-"
						}
						sub={t("transactionCount", { count: stats.count })}
					/>
				</div>
				<div className="flex flex-col">
					<div className="flex flex-row items-center justify-between">
						<span className="text-sm text-muted-foreground">
							{t("transactions")}
						</span>
						{newestFirst.length > COMPACT_COUNT && (
							<AllTransactions trades={newestFirst} />
						)}
					</div>
					<TradeList trades={newestFirst.slice(0, COMPACT_COUNT)} />
				</div>
			</CardContent>
		</Card>
	)
}

function TradeList({ trades }: { trades: Trade[] }) {
	const t = useTranslations("asset.position")
	const { formatDateString, numberFormat } = useFormatters()
	return (
		<ul className="flex flex-col divide-y">
			{trades.map(trade => {
				const buy = tradeKind(trade) === "buy"
				return (
					<li
						key={trade.id}
						className="flex flex-row items-center gap-3 py-2 min-w-0"
					>
						<span
							aria-hidden
							className={cn(
								"size-6 shrink-0 rounded-full grid place-items-center text-xs font-bold text-background",
								buy ? "bg-win" : "bg-loss"
							)}
						>
							{buy ? t("buyInitial") : t("sellInitial")}
						</span>
						<div className="flex flex-col min-w-0 grow">
							<span className="text-sm truncate">
								{buy ? t("buy") : t("sell")} ·{" "}
								{numberFormat.format(Math.abs(trade.amount))} x{" "}
								{currencyFormat.format(trade.price ?? 0)}
							</span>
							<span className="text-xs text-muted-foreground">
								{formatDateString(trade.tstamp)}
							</span>
						</div>
						<span className="number tabular-nums text-sm shrink-0">
							{currencyFormat.format(tradeTotal(trade))}
						</span>
					</li>
				)
			})}
		</ul>
	)
}

function AllTransactions({ trades }: { trades: Trade[] }) {
	const t = useTranslations("asset.position")
	const isMobile = useIsMobile()
	return (
		<Sheet>
			<SheetTrigger render={<Button variant="ghost" size="sm" />}>
				{t("showAll")}
			</SheetTrigger>
			<SheetContent
				side={isMobile ? "bottom" : "right"}
				className="max-h-[85dvh] md:max-h-none"
			>
				<SheetHeader>
					<SheetTitle>{t("transactions")}</SheetTitle>
					<SheetDescription>
						{t("inPortfolio", { count: trades.length })}
					</SheetDescription>
				</SheetHeader>
				<div className="overflow-y-auto px-4 pb-4">
					<TradeList trades={trades} />
				</div>
			</SheetContent>
		</Sheet>
	)
}
