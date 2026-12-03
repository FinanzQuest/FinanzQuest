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

const Y_MAX = (() => {
	const months = (65 - 18) * 12
	let value = 0
	for (let m = 0; m < months; m++) value = (value + 500) * (1 + 7 / 100 / 12)
	return Math.round(value)
})()

function calcSparplan(startAge: number, monthlyRate: number, rate: number) {
	const months = (65 - startAge) * 12
	let value = 0
	const yearlyData: { age: number; value: number }[] = []
	for (let m = 0; m < months; m++) {
		value = (value + monthlyRate) * (1 + rate / 100 / 12)
		if (m % 12 === 11) {
			yearlyData.push({
				age: startAge + Math.floor(m / 12) + 1,
				value: Math.round(value),
			})
		}
	}
	return yearlyData
}

export function FaktorZeit() {
	const t = useTranslations("tutorial_grundlagen.faktorZeit")
	const { currencyFormat } = useFormatters()
	const formatK = useFormatK()
	const [ageA, setAgeA] = useState(25)
	const [ageB, setAgeB] = useState(35)
	const [monthly, setMonthly] = useState(100)

	const dataA = calcSparplan(ageA, monthly, 7)
	const dataB = calcSparplan(ageB, monthly, 7)

	const endA = dataA[dataA.length - 1]?.value ?? 0
	const endB = dataB[dataB.length - 1]?.value ?? 0

	const allAges = Array.from(
		new Set([...dataA.map(d => d.age), ...dataB.map(d => d.age)])
	).sort((a, b) => a - b)
	const chartData = allAges.map(age => ({
		age,
		A: dataA.find(d => d.age === age)?.value ?? null,
		B: dataB.find(d => d.age === age)?.value ?? null,
	}))

	return (
		<DiagramFrame>
			<div className="grid grid-cols-2 gap-3">
				<div className="flex flex-col gap-1 rounded-lg border bg-muted/60 p-3">
					<span className="text-xs text-muted-foreground">
						{t("startAt", { age: ageA })}
					</span>
					<span className="text-xl font-bold text-emerald-500">
						{currencyFormat.format(endA)}
					</span>
					<span className="text-xs text-foreground/60">
						{t("investYears", { years: 65 - ageA })}
					</span>
				</div>
				<div className="flex flex-col gap-1 rounded-lg border bg-muted/60 p-3">
					<span className="text-xs text-muted-foreground">
						{t("startAt", { age: ageB })}
					</span>
					<span className="text-xl font-bold text-foreground/70">
						{currencyFormat.format(endB)}
					</span>
					<span className="text-xs text-foreground/60">
						{t("investYears", { years: 65 - ageB })}
					</span>
				</div>
			</div>

			<ResponsiveContainer width="100%" height={200}>
				<LineChart
					data={chartData}
					margin={{ top: 4, right: 4, left: -10, bottom: 0 }}
				>
					<CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
					<XAxis
						dataKey="age"
						tick={axisTick}
						tickLine={false}
						label={{
							value: t("ageAxis"),
							position: "insideBottomRight",
							fill: "var(--muted-foreground)",
							fontSize: 11,
							offset: -5,
						}}
					/>
					<YAxis
						tick={axisTick}
						tickLine={false}
						tickFormatter={v => formatK(v, 0)}
						width={55}
						domain={[0, Y_MAX]}
					/>
					<Tooltip
						contentStyle={tooltipStyle}
						labelFormatter={v => t("ageTooltip", { age: String(v) })}
						formatter={(v, name) => [currencyFormat.format(v as number), name]}
					/>
					<Legend wrapperStyle={legendStyle} />
					<Line
						type="monotone"
						dataKey="A"
						name={t("startAt", { age: ageA })}
						stroke="#10b981"
						strokeWidth={2.5}
						dot={false}
						connectNulls={false}
					/>
					<Line
						type="monotone"
						dataKey="B"
						name={t("startAt", { age: ageB })}
						stroke="var(--muted-foreground)"
						strokeWidth={2}
						dot={false}
						strokeDasharray="5 5"
						connectNulls={false}
					/>
				</LineChart>
			</ResponsiveContainer>

			<Controls>
				<SliderField
					label={t("startAgeA")}
					display={t("ageValue", { age: ageA })}
					min={18}
					max={50}
					step={1}
					value={ageA}
					onChange={v => setAgeA(Math.min(v, ageB - 1))}
				/>
				<SliderField
					label={t("startAgeB")}
					display={t("ageValue", { age: ageB })}
					min={18}
					max={60}
					step={1}
					value={ageB}
					onChange={v => setAgeB(Math.max(v, ageA + 1))}
				/>
				<SliderField
					label={t("monthlyRate")}
					display={currencyFormat.format(monthly)}
					min={25}
					max={500}
					step={25}
					value={monthly}
					onChange={setMonthly}
				/>
			</Controls>

			{ageA < ageB && (
				<p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm leading-relaxed text-emerald-700 dark:text-emerald-200">
					{t.rich("summary", {
						years: ageB - ageA,
						more: currencyFormat.format(endA - endB),
						extra: currencyFormat.format((ageB - ageA) * 12 * monthly),
						strong: chunks => <span className="font-semibold">{chunks}</span>,
					})}
				</p>
			)}
		</DiagramFrame>
	)
}
