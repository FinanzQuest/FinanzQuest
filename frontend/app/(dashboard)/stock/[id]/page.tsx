import { cacheLife, cacheTag } from "next/cache"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import {
	AssetDetails,
	AssetDetailsSkeleton,
} from "@/components/asset_details/asset_details"
import { AutoRefresh } from "@/components/auto_refresh"
import { ErrorCard, StockHeader } from "@/components/cards/cards"
import { ChartCard } from "@/components/cards/client"
import { StockPositionCard } from "@/components/cards/stock_position"
import { PageShell } from "@/components/page_shell"
import type { DepotPosition, LatestPrice } from "@/database/custom_types"
import { fetchStockData } from "@/database/fetch_stock_data"
import { getServerClient, getUser } from "@/lib/auth"
import {
	formatter as formatPrices,
	intradayFormatter,
} from "@/lib/data/formatter"
import type { Trade } from "@/lib/data/trades"
import { getDepotId } from "@/lib/get_depot_id"
import { getDateCertainDaysAgo, msPerDay, toISODateOnly } from "@/lib/util"
import { createPublicClient } from "@/utils/supabase/public"

export default async function Page(props: { params: Promise<{ id: string }> }) {
	const id = Number.parseInt((await props.params).id, 10)

	if (id < 0 || !Number.isInteger(id)) {
		return <ErrorCard error={new Error("Invalid ID")} />
	}

	const { depotId, error: depotIdError } = await getDepotId()

	if (depotIdError || !depotId) {
		return <ErrorCard error={depotIdError || new Error("Depot ID not found")} />
	}

	// parallel statt sequentiell
	const [
		{ depot, error, positions, commission, trades, depotValue },
		{
			info,
			prices,
			pricesWeekly,
			pricesIntraday,
			latestPrice,
			error: fetchError,
		},
	] = await Promise.all([dataFetcher(id, depotId), fetchStockDataCached(id)])

	if (error || fetchError) {
		return (
			<main className="flex flex-row w-full h-full grow shrink justify-center items-center">
				<ErrorCard
					className="w-fit"
					error={error ?? new Error(fetchError ?? "Unknown error")}
				/>
			</main>
		)
	}

	const { dataWithEmptyDays: pricesWithEmptyDays, data: pricesFiltered } =
		formatPrices(prices ?? [])
	const { dataWithEmptyDays: pricesWeeklyWithEmptyDays } = formatPrices(
		pricesWeekly ?? [],
		7
	)
	const pricesIntraday1d = intradayFormatter(pricesIntraday, 1)
	const pricesIntraday5d = intradayFormatter(pricesIntraday, 5)
	const quote = getQuote(pricesFiltered, latestPrice)

	return (
		<PageShell>
			<AutoRefresh />
			<StockHeader
				price={quote.price}
				previousClose={quote.previousClose}
				dayOpen={quote.dayOpen}
				quoteTime={quote.quoteTime}
				stock={info[0]}
				depot={depot}
				position={positions.at(0)}
				commission={commission}
				depotValue={depotValue}
			/>
			<ChartCard
				className="w-full"
				assetId={id}
				prices={pricesWithEmptyDays}
				pricesWeekly={pricesWeeklyWithEmptyDays}
				pricesIntraday1d={pricesIntraday1d}
				pricesIntraday5d={pricesIntraday5d}
				previousClose={quote.previousClose}
				trades={trades}
			/>
			{depot && (
				<StockPositionCard
					trades={trades}
					price={quote.price ?? positions.at(0)?.price ?? null}
					depotValue={depotValue}
				/>
			)}
			{/* streams in after the prices: facts, holdings, countries */}
			<Suspense fallback={<AssetDetailsSkeleton />}>
				<AssetDetails id={id} />
			</Suspense>
		</PageShell>
	)
}

// const dataFetcherUncached = async (user: User, stockId: number) => {}

/**
 * Prices are public and the same for every user: cached per asset for a
 * minute across all requests ("use cache"; new 15-minute bars arrive at most
 * that much later), instead of four queries per user and auto-refresh.
 * Errors are returned as messages (cache entries must be serializable).
 */
async function fetchStockDataCached(id: number) {
	"use cache"
	cacheLife("minutes")
	cacheTag(`asset-${id}`)
	const { error, ...data } = await fetchStockData(
		id,
		createPublicClient(),
		getDateCertainDaysAgo(365),
		getDateCertainDaysAgo(5 * 365),
		// enough calendar days to cover the last 5 trading days ("5T")
		getDateCertainDaysAgo(9)
	)
	return { ...data, error: error?.message ?? null }
}

/**
 * Current price, its time, and the reference prices of the current trading
 * day. The current day is the newer of the last daily row (may be today's
 * partial candle) and the quote's day; the previous close is the last daily
 * row before it.
 */
function getQuote(
	daily: Array<{ tstamp: string; open: number; close: number }>,
	latest: LatestPrice | null
) {
	const lastDaily = daily.at(-1)
	// a daily close is valid as of the end of its day (api.daily_price_as_of)
	const dailyAsOf = lastDaily
		? new Date(
				Math.min(Date.parse(lastDaily.tstamp) + msPerDay, Date.now())
			).toISOString()
		: null
	const quoteTime = latest?.tstamp ?? dailyAsOf
	// -1 ms: a daily close valid as of midnight belongs to the day before
	const quoteDay = quoteTime
		? toISODateOnly(new Date(Date.parse(quoteTime) - 1))
		: null
	const currentDay = [lastDaily?.tstamp, quoteDay]
		.filter((d): d is string => !!d)
		.reduce<string | null>((a, b) => (a && a > b ? a : b), null)

	const previous = currentDay
		? daily.findLast(row => row.tstamp < currentDay)
		: undefined
	const today = currentDay
		? daily.find(row => row.tstamp === currentDay)
		: undefined

	return {
		price: latest?.close ?? lastDaily?.close ?? null,
		quoteTime,
		previousClose: previous?.close ?? null,
		dayOpen: today?.open ?? null,
	}
}

const dataFetcher = async (stockId: number, depotId: number) => {
	const client = await getServerClient()
	const { user } = await getUser()
	if (!user) redirect("/auth/login")

	const empty = {
		positions: null,
		commission: null,
		trades: [] as Trade[],
		depotValue: 0,
	}

	const { data: depot, error: depotError } = await client
		.schema("depots")
		.from("depots")
		.select()
		.eq("id", depotId)
		.contains("users", [user.id])
		.limit(1)
		.maybeSingle()

	if (depotError) return { depot: null, error: depotError, ...empty }
	if (!depot) redirect("/new_depot")

	// parallel statt sequentiell
	const [
		{ data: positionRows, error: positionError },
		{ data: commission, error: commissionError },
		{ data: tradeRows, error: tradeError },
	] = await Promise.all([
		// all open positions: the depot total is needed for the share
		client
			.schema("depots")
			.rpc("get_position_profits", { p_depot_id: depot.id }),
		client.schema("depots").rpc("get_commission"),
		client
			.schema("depots")
			.from("transactions")
			.select("id, tstamp, amount, price, commission")
			.eq("depot_id", depot.id)
			.eq("asset_id", stockId)
			.order("tstamp")
			.order("id"),
	])

	const failure = positionError ?? commissionError ?? tradeError
	if (failure) return { depot, error: failure, ...empty }

	const depotValue =
		depot.cash +
		(positionRows ?? []).reduce((a, p) => a + (p.market_value ?? 0), 0)
	const positions: DepotPosition[] = (positionRows ?? [])
		.filter(p => p.asset_id === stockId)
		.map(p => ({
			asset_id: p.asset_id,
			amount: p.current_amount,
			worth: p.market_value ?? 0,
			price: p.current_price,
		}))

	return {
		depot,
		error: null,
		positions,
		commission: commission ?? 0,
		trades: tradeRows ?? [],
		depotValue,
	}
}
