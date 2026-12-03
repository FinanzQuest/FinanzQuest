"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import {
	CartesianGrid,
	Line,
	LineChart,
	ResponsiveContainer,
	XAxis,
	YAxis,
} from "recharts"
import { cn } from "@/lib/utils"
import { RED } from "./shared"

interface Crash {
	id: "dotcom" | "fin" | "euro" | "covid" | "zins"
	drawdown: number
	monthsDown: number
	monthsRecovery: number
}

// Approximate values for a global stock index (MSCI World, USD), rounded.
const crashes: Crash[] = [
	{
		id: "dotcom",
		drawdown: -49,
		monthsDown: 31,
		monthsRecovery: 84,
	},
	{
		id: "fin",
		drawdown: -57,
		monthsDown: 17,
		monthsRecovery: 66,
	},
	{
		id: "euro",
		drawdown: -19,
		monthsDown: 5,
		monthsRecovery: 12,
	},
	{
		id: "covid",
		drawdown: -34,
		monthsDown: 1,
		monthsRecovery: 6,
	},
	{
		id: "zins",
		drawdown: -26,
		monthsDown: 9,
		monthsRecovery: 24,
	},
]

export function CrashTimeline() {
	const t = useTranslations("tutorial_psychologie.crashTimeline")
	const [id, setId] = useState("dotcom")
	const c = crashes.find(x => x.id === id) ?? crashes[0]
	const trough = 100 + c.drawdown
	const data = [
		{ m: 0, v: 100 },
		{ m: c.monthsDown, v: trough },
		{ m: c.monthsRecovery, v: 100 },
	]
	return (
		<div className="rounded-xl border border-border bg-card p-4 space-y-3">
			<div className="flex flex-wrap gap-2">
				{crashes.map(x => (
					<button
						key={x.id}
						type="button"
						onClick={() => setId(x.id)}
						aria-pressed={x.id === id}
						className={cn(
							"rounded-full border px-3 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none",
							x.id === id
								? "border-foreground bg-foreground text-background"
								: "border-border text-muted-foreground hover:text-foreground"
						)}
					>
						{t(`crashes.${x.id}.label`)}
					</button>
				))}
			</div>
			<div className="grid grid-cols-3 gap-2 text-center">
				<Stat
					label={t("trough")}
					value={t("troughValue", { value: c.drawdown })}
					red
				/>
				<Stat
					label={t("crash")}
					value={t("crashValue", { months: c.monthsDown })}
				/>
				<Stat
					label={t("recovery")}
					value={t("recoveryValue", { months: c.monthsRecovery })}
				/>
			</div>
			<p className="text-sm text-foreground/75">
				<span className="font-medium">{t(`crashes.${c.id}.period`)}:</span>{" "}
				{t(`crashes.${c.id}.cause`)}
			</p>
			<div
				className="h-40 w-full"
				role="img"
				aria-label={t("chartLabel", {
					drop: Math.abs(c.drawdown),
					months: c.monthsRecovery,
				})}
			>
				<ResponsiveContainer width="100%" height="100%">
					<LineChart
						data={data}
						margin={{ top: 8, right: 8, bottom: 0, left: -20 }}
					>
						<CartesianGrid strokeDasharray="3 3" opacity={0.3} />
						<XAxis
							dataKey="m"
							type="number"
							domain={[0, 84]}
							tick={{ fontSize: 11 }}
						/>
						<YAxis domain={[30, 105]} tick={{ fontSize: 11 }} />
						<Line
							dataKey="v"
							stroke={RED}
							strokeWidth={2}
							dot
							isAnimationActive={false}
						/>
					</LineChart>
				</ResponsiveContainer>
			</div>
			<p className="text-xs text-muted-foreground">{t("note")}</p>
		</div>
	)
}

function Stat({
	label,
	value,
	red,
}: {
	label: string
	value: string
	red?: boolean
}) {
	return (
		<div className="rounded-lg bg-muted/50 p-2">
			<div className={cn("text-sm font-semibold", red && "text-rose-500")}>
				{value}
			</div>
			<div className="text-[11px] text-muted-foreground leading-tight">
				{label}
			</div>
		</div>
	)
}
