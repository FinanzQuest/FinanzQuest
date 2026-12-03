"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import {
	CartesianGrid,
	Legend,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts"
import { useFormatters } from "@/lib/use_formatters"
import {
	axisTick,
	Controls,
	DiagramFrame,
	legendStyle,
	SliderField,
	tooltipStyle,
	useFormatK,
} from "./shared"

function calcGrowth(startCapital: number, rate: number, years: number) {
	return Array.from({ length: years + 1 }, (_, i) => ({
		year: i,
		mitZinseszins: Math.round(startCapital * (1 + rate / 100) ** i),
		ohneZinseszins: Math.round(startCapital + startCapital * (rate / 100) * i),
	}))
}

export function Zinseszins() {
	const t = useTranslations("tutorial_grundlagen.zinseszins")
	const { currencyFormat, percentFormat } = useFormatters()
	const formatK = useFormatK()
	const [startCapital, setStartCapital] = useState(1000)
	const [rate, setRate] = useState(7)
	const [years, setYears] = useState(30)

	const data = calcGrowth(startCapital, rate, years)
	const withCompound = data[data.length - 1].mitZinseszins
	const withoutCompound = data[data.length - 1].ohneZinseszins

	return (
		<DiagramFrame>
			<div className="flex flex-wrap items-center justify-between gap-4">
				<span className="text-sm font-semibold text-foreground">
					{t("growthOver", { years })}
				</span>
				<div className="flex gap-6">
					<div className="flex flex-col items-end">
						<span className="text-xs text-muted-foreground">
							{t("withoutCompound")}
						</span>
						<span className="font-bold text-foreground/60">
							{formatK(withoutCompound)}
						</span>
					</div>
					<div className="flex flex-col items-end">
						<span className="text-xs text-muted-foreground">
							{t("withCompound")}
						</span>
						<span className="text-xl font-bold text-emerald-500">
							{formatK(withCompound)}
						</span>
					</div>
				</div>
			</div>

			<ResponsiveContainer width="100%" height={200}>
				<LineChart
					data={data}
					margin={{ top: 4, right: 4, left: -10, bottom: 0 }}
				>
					<CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
					<XAxis
						dataKey="year"
						tick={axisTick}
						tickLine={false}
						label={{
							value: t("yearsAxis"),
							position: "insideBottomRight",
							fill: "var(--muted-foreground)",
							fontSize: 11,
							offset: -5,
						}}
					/>
					<YAxis
						tick={axisTick}
						tickLine={false}
						tickFormatter={v => formatK(v)}
						width={55}
					/>
					<Tooltip
						contentStyle={tooltipStyle}
						labelFormatter={v => t("yearTooltip", { year: String(v) })}
						formatter={(v, name) => [currencyFormat.format(v as number), name]}
					/>
					<Legend wrapperStyle={legendStyle} />
					<Line
						isAnimationActive={false}
						type="monotone"
						dataKey="ohneZinseszins"
						name={t("legendWithout")}
						stroke="var(--muted-foreground)"
						strokeWidth={2}
						dot={false}
						strokeDasharray="5 5"
					/>
					<Line
						isAnimationActive={false}
						type="monotone"
						dataKey="mitZinseszins"
						name={t("legendWith")}
						stroke="#10b981"
						strokeWidth={2.5}
						dot={false}
					/>
				</LineChart>
			</ResponsiveContainer>

			<Controls>
				<SliderField
					label={t("startCapital")}
					display={currencyFormat.format(startCapital)}
					min={100}
					max={10000}
					step={100}
					value={startCapital}
					onChange={setStartCapital}
				/>
				<SliderField
					label={t("return")}
					display={percentFormat.format(rate / 100)}
					min={1}
					max={12}
					step={0.5}
					value={rate}
					onChange={setRate}
				/>
				<SliderField
					label={t("period")}
					display={t("yearsValue", { years })}
					min={5}
					max={50}
					step={1}
					value={years}
					onChange={setYears}
				/>
			</Controls>
		</DiagramFrame>
	)
}
