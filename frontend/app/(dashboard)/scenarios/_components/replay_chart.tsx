"use client"

import {
	CartesianGrid,
	Line,
	LineChart,
	ReferenceDot,
	ResponsiveContainer,
	XAxis,
	YAxis,
} from "recharts"
import { currencyFormatFixedLength } from "@/lib/cash_display_string"
import { dayFormat } from "@/lib/util"
import type { ScenarioDay, ScenarioTrade } from "../_lib/scenario_types"

/**
 * Price line of the revealed days. The x-axis spans the whole scenario
 * (0..lastDayIndex) so the player sees how far the replay has come.
 */
export function ReplayChart({
	days,
	trades,
	lastDayIndex,
}: {
	days: ScenarioDay[]
	trades: ScenarioTrade[]
	lastDayIndex: number
}) {
	const dateByIndex = new Map(days.map(d => [d.day_index, d.tstamp]))
	const priceByIndex = new Map(days.map(d => [d.day_index, d.close]))

	return (
		<div
			className="h-64 w-full md:h-80"
			role="img"
			aria-label="Kursverlauf des Szenarios mit Deinen Käufen und Verkäufen"
		>
			<ResponsiveContainer width="100%" height="100%">
				<LineChart
					data={days}
					margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
				>
					<CartesianGrid strokeDasharray="3 3" opacity={0.3} />
					<XAxis
						dataKey="day_index"
						type="number"
						domain={[0, lastDayIndex]}
						tick={{ fontSize: 11 }}
						tickFormatter={(i: number) => {
							const t = dateByIndex.get(i)
							return t ? dayFormat.format(new Date(t)) : ""
						}}
					/>
					<YAxis
						domain={["auto", "auto"]}
						width={56}
						tick={{ fontSize: 11 }}
						tickFormatter={(v: number) => currencyFormatFixedLength.format(v)}
					/>
					<Line
						dataKey="close"
						stroke="var(--primary)"
						strokeWidth={2}
						dot={false}
						isAnimationActive={false}
					/>
					{trades.map(t => {
						const y = priceByIndex.get(t.day_index)
						if (y === undefined) return null
						return (
							<ReferenceDot
								key={t.id}
								x={t.day_index}
								y={y}
								r={5}
								fill={t.side === "buy" ? "var(--win)" : "var(--loss)"}
								stroke="var(--background)"
								ifOverflow="visible"
							/>
						)
					})}
				</LineChart>
			</ResponsiveContainer>
		</div>
	)
}
