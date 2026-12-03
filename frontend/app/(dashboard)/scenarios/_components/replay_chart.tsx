"use client"

import { useTranslations } from "next-intl"
import {
	Area,
	ComposedChart,
	ReferenceDot,
	ReferenceLine,
	XAxis,
	YAxis,
} from "recharts"
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
} from "@/components/ui/chart"
import { Separator } from "@/components/ui/separator"
import { currencyFormat } from "@/lib/cash_display_string"
import { useFormatters } from "@/lib/use_formatters"
import type {
	ScenarioDay,
	ScenarioEvent,
	ScenarioTrade,
} from "../_lib/scenario_types"

/** Day index an event appears on: the first revealed day on or after its date. */
export function eventDayIndex(days: ScenarioDay[], ev: ScenarioEvent) {
	const date = ev.event_date.slice(0, 10)
	const hit = days.find(d => d.tstamp.slice(0, 10) >= date)
	return (hit ?? days.at(-1))?.day_index ?? null
}

/**
 * Price area of the revealed days in the style of the stock page. Only days
 * up to the current run day are ever passed in, so nothing leaks the future.
 * The x-axis spans the whole scenario so the player sees how far it has come.
 */
export function ReplayChart({
	days,
	trades,
	events,
	lastDayIndex,
}: {
	days: ScenarioDay[]
	trades: ScenarioTrade[]
	events: ScenarioEvent[]
	lastDayIndex: number
}) {
	const t = useTranslations("scenarios.chart")
	const { dayFormat } = useFormatters()
	const chartConfig = { close: { label: t("price") } } satisfies ChartConfig
	const dateByIndex = new Map(days.map(d => [d.day_index, d.tstamp]))
	const priceByIndex = new Map(days.map(d => [d.day_index, d.close]))
	const startValue = days[0]?.close ?? 0
	const closes = days.map(d => d.close)
	const min = Math.min(startValue, ...closes)
	const max = Math.max(startValue, ...closes)
	const offset = max === min ? 0.5 : (max - startValue) / (max - min)

	const eventsByDay = new Map<number, ScenarioEvent[]>()
	for (const ev of events) {
		const idx = eventDayIndex(days, ev)
		if (idx === null) continue
		eventsByDay.set(idx, [...(eventsByDay.get(idx) ?? []), ev])
	}
	const tradesByDay = new Map<number, ScenarioTrade[]>()
	for (const t of trades) {
		tradesByDay.set(t.day_index, [...(tradesByDay.get(t.day_index) ?? []), t])
	}

	return (
		<ChartContainer
			config={chartConfig}
			className="h-64 w-full md:h-80"
			role="img"
			aria-label={t("ariaLabel")}
		>
			<ComposedChart accessibilityLayer data={days}>
				<defs>
					<linearGradient id="replay_fill" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="var(--win)" stopOpacity={0.35} />
						<stop
							offset={`${offset * 100}%`}
							stopColor="var(--win)"
							stopOpacity={0.1}
						/>
						<stop
							offset={`${offset * 100}%`}
							stopColor="var(--loss)"
							stopOpacity={0.1}
						/>
						<stop offset="100%" stopColor="var(--loss)" stopOpacity={0.35} />
					</linearGradient>
					<linearGradient id="replay_stroke" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor="var(--win)" />
						<stop offset={`${offset * 100}%`} stopColor="var(--win)" />
						<stop offset={`${offset * 100}%`} stopColor="var(--loss)" />
						<stop offset="100%" stopColor="var(--loss)" />
					</linearGradient>
				</defs>
				<XAxis
					className="number"
					dataKey="day_index"
					type="number"
					domain={[0, lastDayIndex]}
					allowDecimals={false}
					tickFormatter={(i: number) => {
						const ts = dateByIndex.get(i)
						return ts ? dayFormat.format(new Date(ts)) : ""
					}}
				/>
				<YAxis
					hide
					domain={[
						(lo: number) => Math.min(lo, startValue),
						(hi: number) => Math.max(hi, startValue),
					]}
				/>
				<ChartTooltip
					isAnimationActive={false}
					content={
						<ReplayTooltip
							dateByIndex={dateByIndex}
							eventsByDay={eventsByDay}
							tradesByDay={tradesByDay}
						/>
					}
				/>
				<ReferenceLine
					y={startValue}
					strokeWidth={0.5}
					stroke="var(--foreground)"
					strokeOpacity={0.5}
					strokeDasharray="6 3"
				/>
				{[...eventsByDay.keys()].map(i => (
					<ReferenceLine
						key={`ev-${i}`}
						x={i}
						stroke="var(--primary)"
						strokeOpacity={0.5}
						strokeDasharray="2 3"
					/>
				))}
				<Area
					baseValue={startValue}
					dataKey="close"
					type="linear"
					fillOpacity={1}
					stroke="url(#replay_stroke)"
					strokeWidth={2}
					fill="url(#replay_fill)"
					isAnimationActive={false}
				/>
				{[...eventsByDay.keys()].map(i => {
					const y = priceByIndex.get(i)
					if (y === undefined) return null
					return (
						<ReferenceDot
							key={`evdot-${i}`}
							x={i}
							y={y}
							r={4}
							fill="var(--primary)"
							stroke="var(--background)"
							strokeWidth={1.5}
							ifOverflow="visible"
						/>
					)
				})}
				{[...tradesByDay.entries()].map(([i, ts]) => {
					const y = priceByIndex.get(i)
					if (y === undefined) return null
					const buy =
						ts.reduce((n, t) => n + (t.side === "buy" ? 1 : -1), 0) >= 0
					return (
						<ReferenceDot
							key={`trade-${i}`}
							x={i}
							y={y}
							ifOverflow="visible"
							shape={({
								cx,
								cy,
							}: {
								cx?: number | string
								cy?: number | string
							}) => (
								<g pointerEvents="none">
									<circle
										cx={cx}
										cy={cy}
										r={9}
										fill={buy ? "var(--win)" : "var(--loss)"}
										stroke="var(--background)"
										strokeWidth={1.5}
									/>
									<text
										x={cx}
										y={cy}
										textAnchor="middle"
										dominantBaseline="central"
										fontSize={10}
										fontWeight={700}
										fill="var(--background)"
									>
										{buy ? t("markerBuy") : t("markerSell")}
									</text>
								</g>
							)}
						/>
					)
				})}
			</ComposedChart>
		</ChartContainer>
	)
}

function ReplayTooltip({
	active,
	payload,
	dateByIndex,
	eventsByDay,
	tradesByDay,
}: {
	active?: boolean
	payload?: { payload?: ScenarioDay }[]
	dateByIndex: Map<number, string>
	eventsByDay: Map<number, ScenarioEvent[]>
	tradesByDay: Map<number, ScenarioTrade[]>
}) {
	const t = useTranslations("scenarios.chart")
	const { dayFormat, sharesFormat } = useFormatters()
	const row = payload?.[0]?.payload
	if (!active || !row) return null
	const tstamp = dateByIndex.get(row.day_index)
	const evs = eventsByDay.get(row.day_index) ?? []
	const ts = tradesByDay.get(row.day_index) ?? []
	return (
		<div className="max-w-64 rounded border bg-background p-2 text-sm shadow">
			<div className="font-semibold">
				{tstamp ? dayFormat.format(new Date(tstamp)) : ""}
			</div>
			<Separator className="my-2" />
			<div className="number">{currencyFormat.format(row.close)}</div>
			{evs.map(ev => (
				<div key={ev.id} className="mt-2 text-xs">
					<span className="font-medium text-primary">{t("news")}</span>
					{ev.title}
				</div>
			))}
			{ts.map(tr => (
				<div key={tr.id} className="mt-1 text-xs">
					{t("trade", {
						side: tr.side,
						units: sharesFormat.format(tr.units),
						price: currencyFormat.format(tr.price),
					})}
				</div>
			))}
		</div>
	)
}
