"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import {
	Bar,
	BarChart,
	CartesianGrid,
	Legend,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts"
import { Slider } from "@/components/ui/slider"
import { useFormatters } from "@/lib/use_formatters"

const PRIMARY = "var(--foreground)"
const SECONDARY = "var(--chart-2)"
const one = (v: number | readonly number[]) =>
	Array.isArray(v) ? (v[0] ?? 0) : (v as number)
const TICK = { fill: "var(--muted-foreground)", fontSize: 11 }

/** Shared chart text: percent / euro templates and the generic series name. */
function useChartText() {
	const t = useTranslations("tutorial_etfs.chart")
	const { numberFormat } = useFormatters()
	return {
		t,
		numberFormat,
		pct: (v: unknown) =>
			t("percent", { value: numberFormat.format(Number(v)) }),
		eur: (v: unknown) =>
			t("eur", { value: numberFormat.format(Math.round(Number(v))) }),
	}
}

function Frame({
	children,
	note,
}: {
	children: React.ReactNode
	note?: string
}) {
	return (
		<div className="flex flex-col gap-2 rounded-2xl border bg-card p-3">
			{children}
			{note && <p className="text-xs text-muted-foreground">{note}</p>}
		</div>
	)
}

/** Horizontal bars, one value per row (percent). */
export function HBars({
	data,
	height,
	note,
	plain,
}: {
	data: { name: string; value: number }[]
	height?: number
	note?: string
	/** Plain numbers (counts) instead of percent. */
	plain?: boolean
}) {
	const { t, numberFormat, pct } = useChartText()
	const fmt = (v: unknown) => (plain ? numberFormat.format(Number(v)) : pct(v))
	return (
		<Frame note={note}>
			<div style={{ height: height ?? data.length * 30 + 20 }}>
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={data}
						layout="vertical"
						margin={{ left: 0, right: 16, top: 0, bottom: 0 }}
					>
						<XAxis type="number" hide />
						<YAxis
							type="category"
							dataKey="name"
							width={96}
							tick={TICK}
							axisLine={false}
							tickLine={false}
						/>
						<Tooltip formatter={fmt} cursor={{ fill: "var(--muted)" }} />
						<Bar
							dataKey="value"
							name={t("share")}
							fill={PRIMARY}
							radius={4}
							label={{
								position: "right",
								fontSize: 11,
								fill: "var(--muted-foreground)",
								formatter: fmt,
							}}
						/>
					</BarChart>
				</ResponsiveContainer>
			</div>
		</Frame>
	)
}

/** Vertical grouped bars with two series. */
export function CompareBars({
	data,
	a,
	b,
	note,
}: {
	data: { name: string; a: number; b: number }[]
	a: string
	b: string
	note?: string
}) {
	const { t, pct } = useChartText()
	return (
		<Frame note={note}>
			<div className="h-56">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
						<CartesianGrid vertical={false} stroke="var(--border)" />
						<XAxis
							dataKey="name"
							tick={TICK}
							axisLine={false}
							tickLine={false}
						/>
						<YAxis
							tick={TICK}
							axisLine={false}
							tickLine={false}
							unit={t("axisPercent")}
						/>
						<Tooltip formatter={pct} cursor={{ fill: "var(--muted)" }} />
						<Legend wrapperStyle={{ fontSize: 12 }} />
						<Bar dataKey="a" name={a} fill={PRIMARY} radius={[4, 4, 0, 0]} />
						<Bar dataKey="b" name={b} fill={SECONDARY} radius={[4, 4, 0, 0]} />
					</BarChart>
				</ResponsiveContainer>
			</div>
		</Frame>
	)
}

const FIRMS = [
	{ name: "Alpha", cap: 500 },
	{ name: "Beta", cap: 300 },
	{ name: "Gamma", cap: 150 },
	{ name: "Delta", cap: 50 },
]

/** Mini index of four fictional firms: cap-weighted vs equal-weighted. */
export function IndexBuilder() {
	const t = useTranslations("tutorial_etfs.indexBuilder")
	const { numberFormat } = useFormatters()
	const { pct } = useChartText()
	const [moves, setMoves] = useState([10, 0, 0, -20])
	const totalCap = FIRMS.reduce((s, f) => s + f.cap, 0)
	const capRet = FIRMS.reduce((s, f, i) => s + (f.cap / totalCap) * moves[i], 0)
	const eqRet = moves.reduce((s, m) => s + m, 0) / FIRMS.length
	const data = FIRMS.map(f => ({
		name: f.name,
		a: Math.round((f.cap / totalCap) * 100),
		b: 100 / FIRMS.length,
	}))
	return (
		<div className="flex flex-col gap-3">
			<CompareBars
				data={data}
				a={t("capWeighted")}
				b={t("equalWeighted")}
				note={t("note")}
			/>
			<div className="flex flex-col gap-4 rounded-2xl border bg-card p-4">
				{FIRMS.map((f, i) => (
					<div key={f.name} className="flex flex-col gap-2">
						<div className="flex justify-between text-sm">
							<span>{t("price", { name: f.name })}</span>
							<span className="font-semibold tabular-nums">
								{t("move", {
									value: `${moves[i] > 0 ? "+" : ""}${numberFormat.format(moves[i])}`,
								})}
							</span>
						</div>
						<Slider
							min={-50}
							max={50}
							step={5}
							value={[moves[i]]}
							onValueChange={v =>
								setMoves(m => m.map((x, j) => (j === i ? one(v) : x)))
							}
						/>
					</div>
				))}
				<div className="grid grid-cols-2 gap-3 text-center text-sm">
					<div className="rounded-xl bg-muted p-3">
						<div className="text-xs text-muted-foreground">{t("capIndex")}</div>
						<div className="text-lg font-bold tabular-nums">{pct(capRet)}</div>
					</div>
					<div className="rounded-xl bg-muted p-3">
						<div className="text-xs text-muted-foreground">
							{t("equalIndex")}
						</div>
						<div className="text-lg font-bold tabular-nums">{pct(eqRet)}</div>
					</div>
				</div>
			</div>
		</div>
	)
}

/** 30 years, 10.000 EUR at 6 % gross: ETF with chosen TER vs. 0 % costs. */
export function FeeDrag() {
	const t = useTranslations("tutorial_etfs.feeDrag")
	const { numberFormat } = useFormatters()
	const { eur, pct } = useChartText()
	const [ter, setTer] = useState(0.2)
	const gross = 6
	const data = Array.from({ length: 31 }, (_, y) => ({
		year: y,
		free: 10000 * (1 + gross / 100) ** y,
		costly: 10000 * (1 + (gross - ter) / 100) ** y,
	}))
	const last = data[30]
	const lost = last.free - last.costly
	return (
		<div className="flex flex-col gap-3">
			<Frame note={t("note")}>
				<div className="h-56">
					<ResponsiveContainer width="100%" height="100%">
						<LineChart data={data} margin={{ left: -8, right: 8, top: 8 }}>
							<CartesianGrid vertical={false} stroke="var(--border)" />
							<XAxis
								dataKey="year"
								tick={TICK}
								axisLine={false}
								tickLine={false}
								unit={t("yearUnit")}
							/>
							<YAxis
								tick={TICK}
								axisLine={false}
								tickLine={false}
								tickFormatter={v => `${Math.round(Number(v) / 1000)}k`}
							/>
							<Tooltip
								formatter={eur}
								labelFormatter={l => t("yearTooltip", { year: String(l) })}
							/>
							<Legend wrapperStyle={{ fontSize: 12 }} />
							<Line
								dataKey="free"
								name={t("noCosts")}
								stroke={SECONDARY}
								dot={false}
								strokeWidth={2}
							/>
							<Line
								dataKey="costly"
								name={t("withTer", { ter: numberFormat.format(ter) })}
								stroke={PRIMARY}
								dot={false}
								strokeWidth={2}
							/>
						</LineChart>
					</ResponsiveContainer>
				</div>
			</Frame>
			<div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
				<div className="flex justify-between text-sm">
					<span>{t("annualCost")}</span>
					<span className="font-semibold tabular-nums">{pct(ter)}</span>
				</div>
				<Slider
					min={0}
					max={2}
					step={0.05}
					value={[ter]}
					onValueChange={v => setTer(one(v))}
				/>
				<p className="text-sm text-muted-foreground">
					{t.rich("lost", {
						amount: eur(lost),
						share: numberFormat.format((lost / last.free) * 100),
						strong: chunks => (
							<strong className="text-foreground">{chunks}</strong>
						),
					})}
				</p>
			</div>
		</div>
	)
}
