"use client"

import { useTranslations } from "next-intl"
import { useId, useMemo, useState } from "react"
import {
	CartesianGrid,
	Line,
	LineChart,
	ResponsiveContainer,
	XAxis,
	YAxis,
} from "recharts"
import type { OverlayKey } from "@/lib/data/overlays"
import { BENCHMARKS, MOVING_AVERAGES, OVERLAY_COLOR } from "@/lib/data/overlays"
import { useFormatters } from "@/lib/use_formatters"
import { cn } from "@/lib/utils"

/** At most one decimal in the active locale ("1,5" / "1.5"). */
function useFmt() {
	const { fmtDecimal } = useFormatters()
	return (n: number) => fmtDecimal(n) ?? ""
}

/** Percent value (0-100) in the active locale ("12 %" / "12%"). */
function usePct() {
	const { fmtPercent } = useFormatters()
	return (n: number) => fmtPercent(n / 100) ?? ""
}

/** Whole-euro amount, e.g. "100 €" / "€100". */
function useEuro() {
	const { compactMoneyString } = useFormatters()
	return (n: number) => compactMoneyString(n, "EUR") ?? ""
}

/** Amount in millions of euros, e.g. "100 Mio. €" / "€100M". */
function useMillions() {
	const { compactMoneyString } = useFormatters()
	return (n: number) => compactMoneyString(n * 1e6, "EUR") ?? ""
}

function Panel({ children }: { children: React.ReactNode }) {
	return (
		<div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 text-sm">
			{children}
		</div>
	)
}

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-muted/50 px-3 py-2">
			<span className="text-xs text-muted-foreground">{label}</span>
			<span className="text-base font-semibold tabular-nums">{value}</span>
		</div>
	)
}

interface RangeProps {
	label: string
	value: number
	min: number
	max: number
	step: number
	format: (v: number) => string
	onChange: (v: number) => void
}

function Range({ label, value, min, max, step, format, onChange }: RangeProps) {
	const id = useId()
	return (
		<div className="flex flex-col gap-1">
			<label htmlFor={id} className="flex justify-between gap-2">
				<span>{label}</span>
				<span className="font-semibold tabular-nums">{format(value)}</span>
			</label>
			<input
				id={id}
				type="range"
				min={min}
				max={max}
				step={step}
				value={value}
				onChange={e => onChange(Number(e.target.value))}
				className="w-full accent-primary"
			/>
		</div>
	)
}

/* ---------- Lesson 1: profit margin ---------- */

export function MarginExplorer() {
	const t = useTranslations("tutorial_aktien.margin")
	const pct = usePct()
	const mio = useMillions()
	const [revenue, setRevenue] = useState(100)
	const [profit, setProfit] = useState(12)
	const p = Math.min(profit, revenue)
	const margin = (p / revenue) * 100
	return (
		<Panel>
			<Range
				label={t("revenue")}
				value={revenue}
				min={20}
				max={200}
				step={5}
				format={mio}
				onChange={setRevenue}
			/>
			<Range
				label={t("profit")}
				value={p}
				min={0}
				max={60}
				step={1}
				format={mio}
				onChange={setProfit}
			/>
			<div className="h-6 w-full overflow-hidden rounded-full bg-muted">
				<div
					className="h-full bg-primary transition-all"
					style={{ width: `${margin}%` }}
				/>
			</div>
			<div className="grid grid-cols-2 gap-2">
				<Stat label={t("margin")} value={pct(margin)} />
				<Stat label={t("costs")} value={mio(revenue - p)} />
			</div>
		</Panel>
	)
}

/* ---------- Lesson 2: P/E calculator ---------- */

export function KgvCalculator() {
	const t = useTranslations("tutorial_aktien.kgv")
	const fmt = useFmt()
	const pct = usePct()
	const euro = useEuro()
	const [price, setPrice] = useState(100)
	const [eps, setEps] = useState(5)
	const kgv = price / eps
	const label = t(kgv < 12 ? "cheap" : kgv < 25 ? "average" : "expensive")
	return (
		<Panel>
			<Range
				label={t("price")}
				value={price}
				min={20}
				max={300}
				step={5}
				format={euro}
				onChange={setPrice}
			/>
			<Range
				label={t("eps")}
				value={eps}
				min={1}
				max={15}
				step={0.5}
				format={euro}
				onChange={setEps}
			/>
			<div className="grid grid-cols-2 gap-2">
				<Stat label={t("pe")} value={fmt(kgv)} />
				<Stat label={t("earningsYield")} value={pct((eps / price) * 100)} />
			</div>
			<p className="text-muted-foreground">
				{t("summary", { years: fmt(kgv), label })}
			</p>
		</Panel>
	)
}

/* ---------- Sample prices (deterministic) ---------- */

function series(
	n: number,
	start: number,
	drift: number,
	amp: number,
	seed: number
): number[] {
	const out: number[] = []
	let v = start
	for (let i = 0; i < n; i++) {
		const noise =
			Math.sin(i * 1.7 + seed) * 0.6 +
			Math.sin(i * 0.53 + seed * 2) * 0.4 +
			Math.cos(i * 3.1 + seed * 3) * 0.3
		v = v * (1 + drift + (amp * noise) / 100)
		out.push(v)
	}
	return out
}

function stdev(xs: number[]): number {
	const m = xs.reduce((a, b) => a + b, 0) / xs.length
	return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1))
}

/** Annualised volatility (percent) from daily returns. */
function annualVol(prices: number[]): number {
	const r = prices.slice(1).map((p, i) => p / prices[i] - 1)
	return stdev(r) * Math.sqrt(252) * 100
}

const AXIS = {
	stroke: "var(--muted-foreground)",
	fontSize: 11,
	tickLine: false,
	axisLine: false,
} as const

/* ---------- Lesson 3: volatility ---------- */

export function VolatilityCompare() {
	const t = useTranslations("tutorial_aktien.volatility")
	const fmt = useFmt()
	const pct = usePct()
	const data = useMemo(() => {
		const calm = series(120, 100, 0.0005, 0.35, 1)
		const wild = series(120, 100, 0.0005, 1.6, 2)
		return {
			rows: calm.map((c, i) => ({ t: i, calm: c, wild: wild[i] })),
			calmVol: annualVol(calm),
			wildVol: annualVol(wild),
		}
	}, [])
	return (
		<Panel>
			<div className="h-44 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<LineChart
						data={data.rows}
						margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
					>
						<CartesianGrid stroke="var(--border)" vertical={false} />
						<XAxis dataKey="t" hide />
						<YAxis {...AXIS} domain={["auto", "auto"]} tickFormatter={fmt} />
						<Line
							dataKey="calm"
							stroke="var(--overlay-1)"
							dot={false}
							strokeWidth={2}
							isAnimationActive={false}
						/>
						<Line
							dataKey="wild"
							stroke="var(--overlay-5)"
							dot={false}
							strokeWidth={2}
							isAnimationActive={false}
						/>
					</LineChart>
				</ResponsiveContainer>
			</div>
			<div className="grid grid-cols-2 gap-2">
				<Stat label={t("calm")} value={pct(data.calmVol)} />
				<Stat label={t("wild")} value={pct(data.wildVol)} />
			</div>
			<p className="text-muted-foreground">{t("note")}</p>
		</Panel>
	)
}

/* ---------- Lesson 3: Beta ---------- */

export function BetaExplorer() {
	const t = useTranslations("tutorial_aktien.beta")
	const fmt = useFmt()
	const [beta, setBeta] = useState(1.5)
	const rows = useMemo(() => {
		const market = [0, 2, -1, 3, -2, 4, -3, 2, 1, -4, 3, 0]
		let m = 100
		let s = 100
		return market.map((r, i) => {
			m *= 1 + r / 100
			s *= 1 + (r * beta) / 100
			return { t: i, markt: m, aktie: s }
		})
	}, [beta])
	return (
		<Panel>
			<Range
				label={t("label")}
				value={beta}
				min={0.3}
				max={2}
				step={0.1}
				format={fmt}
				onChange={setBeta}
			/>
			<div className="h-44 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<LineChart
						data={rows}
						margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
					>
						<CartesianGrid stroke="var(--border)" vertical={false} />
						<XAxis dataKey="t" hide />
						<YAxis {...AXIS} domain={[70, 130]} tickFormatter={fmt} />
						<Line
							dataKey="markt"
							stroke="var(--muted-foreground)"
							strokeDasharray="4 3"
							dot={false}
							strokeWidth={2}
							isAnimationActive={false}
						/>
						<Line
							dataKey="aktie"
							stroke="var(--overlay-2)"
							dot={false}
							strokeWidth={2}
							isAnimationActive={false}
						/>
					</LineChart>
				</ResponsiveContainer>
			</div>
			<p className="text-muted-foreground">{t("note", { beta: fmt(beta) })}</p>
		</Panel>
	)
}

/* ---------- Lesson 3: 52-week range ---------- */

export function RangeBar() {
	const t = useTranslations("tutorial_aktien.rangeBar")
	const pct = usePct()
	const euro = useEuro()
	const [pos, setPos] = useState(70)
	const low = 80
	const high = 140
	const price = low + ((high - low) * pos) / 100
	return (
		<Panel>
			<Range
				label={t("price")}
				value={price}
				min={low}
				max={high}
				step={1}
				format={euro}
				onChange={v => setPos(((v - low) / (high - low)) * 100)}
			/>
			<div className="relative h-2 rounded-full bg-muted">
				<div
					className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary"
					style={{ left: `${pos}%` }}
				/>
			</div>
			<div className="flex justify-between text-xs text-muted-foreground">
				<span>{t("low", { value: euro(low) })}</span>
				<span>{t("high", { value: euro(high) })}</span>
			</div>
			<p className="text-muted-foreground">
				{t("note", {
					above: pct(pos),
					below: pct(((high - price) / high) * 100),
				})}
			</p>
		</Panel>
	)
}

/* ---------- Lesson 4: Candlestick ---------- */

export function CandleAnatomy() {
	const t = useTranslations("tutorial_aktien.candle")
	const [bull, setBull] = useState(true)
	const open = bull ? 40 : 80
	const close = bull ? 80 : 40
	const high = 95
	const low = 25
	const y = (v: number) => 110 - v
	const color = bull ? "var(--overlay-6)" : "var(--overlay-5)"
	const labels = [
		[high, "high"],
		[open, "open"],
		[close, "close"],
		[low, "low"],
	] as const
	return (
		<Panel>
			<div className="flex gap-2">
				{[true, false].map(b => (
					<button
						key={String(b)}
						type="button"
						onClick={() => setBull(b)}
						className={cn(
							"flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
							bull === b
								? "border-primary bg-primary/10"
								: "border-border text-muted-foreground"
						)}
					>
						{t(b ? "up" : "down")}
					</button>
				))}
			</div>
			<svg
				viewBox="0 0 300 120"
				className="h-40 w-full"
				role="img"
				aria-label={t("aria")}
			>
				<line
					x1="100"
					x2="100"
					y1={y(high)}
					y2={y(low)}
					stroke={color}
					strokeWidth="3"
				/>
				<rect
					x="82"
					width="36"
					y={y(Math.max(open, close))}
					height={Math.abs(open - close)}
					fill={color}
					rx="2"
				/>
				{labels.map(([v, k]) => (
					<g key={k}>
						<line
							x1="120"
							x2="160"
							y1={y(v)}
							y2={y(v)}
							stroke="var(--border)"
							strokeDasharray="3 3"
						/>
						<text x="166" y={y(v) + 4} fontSize="12" fill="var(--foreground)">
							{t(k)}
						</text>
					</g>
				))}
			</svg>
			<p className="text-muted-foreground">
				{t(bull ? "noteUp" : "noteDown")} {t("noteBody")}
			</p>
		</Panel>
	)
}

/* ---------- Lesson 4: Overlays ---------- */

const N = 320

function sma(xs: number[], w: number): (number | null)[] {
	return xs.map((_, i) =>
		i < w - 1 ? null : xs.slice(i - w + 1, i + 1).reduce((a, b) => a + b, 0) / w
	)
}

export function OverlayDemo() {
	const t = useTranslations("tutorial_aktien.overlay")
	const tOverlay = useTranslations("asset.chart.overlays")
	const fmt = useFmt()
	const [active, setActive] = useState<OverlayKey[]>(["ma100"])
	const rows = useMemo(() => {
		const asset = series(N, 100, 0.0006, 0.9, 4)
		const ma100 = sma(asset, 100)
		const ma200 = sma(asset, 200)
		const bm = {
			sp500: series(N, 100, 0.0007, 0.6, 5),
			world: series(N, 100, 0.0005, 0.5, 6),
			em: series(N, 100, 0.0002, 0.7, 7),
			allworld: series(N, 100, 0.0005, 0.5, 8),
		}
		return asset.map((a, i) => ({
			t: i,
			asset: a,
			ma100: ma100[i],
			ma200: ma200[i],
			sp500: bm.sp500[i],
			world: bm.world[i],
			em: bm.em[i],
			allworld: bm.allworld[i],
		}))
	}, [])
	const toggle = (k: OverlayKey) =>
		setActive(a => (a.includes(k) ? a.filter(x => x !== k) : [...a, k]))
	const chips = [...MOVING_AVERAGES, ...BENCHMARKS]
	return (
		<Panel>
			<div className="flex flex-wrap gap-2">
				{chips.map(c => (
					<button
						key={c.key}
						type="button"
						aria-pressed={active.includes(c.key)}
						onClick={() => toggle(c.key)}
						className={cn(
							"flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
							active.includes(c.key)
								? "border-primary bg-primary/10"
								: "border-border text-muted-foreground"
						)}
					>
						<span
							className="size-2 rounded-full"
							style={{ background: OVERLAY_COLOR[c.key] }}
						/>
						{tOverlay(c.key)}
					</button>
				))}
			</div>
			<div className="h-52 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<LineChart
						data={rows}
						margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
					>
						<CartesianGrid stroke="var(--border)" vertical={false} />
						<XAxis dataKey="t" hide />
						<YAxis {...AXIS} domain={["auto", "auto"]} tickFormatter={fmt} />
						<Line
							dataKey="asset"
							stroke="var(--foreground)"
							dot={false}
							strokeWidth={2}
							isAnimationActive={false}
						/>
						{chips
							.filter(c => active.includes(c.key))
							.map(c => (
								<Line
									key={c.key}
									dataKey={c.key}
									stroke={OVERLAY_COLOR[c.key]}
									dot={false}
									strokeWidth={1.5}
									connectNulls={false}
									isAnimationActive={false}
								/>
							))}
					</LineChart>
				</ResponsiveContainer>
			</div>
			<p className="text-muted-foreground">{t("note")}</p>
		</Panel>
	)
}
