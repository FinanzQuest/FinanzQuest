"use client"

import { useTranslations } from "next-intl"
import { type ReactNode, useState } from "react"
import {
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	Line,
	LineChart,
	ReferenceDot,
	ResponsiveContainer,
	XAxis,
	YAxis,
} from "recharts"
import { Slider } from "@/components/ui/slider"
import { useFormatters } from "@/lib/use_formatters"

const GOOD = "#10b981"
const BAD = "#f43f5e"
const NEUTRAL = "#6366f1"
const MUTED = "var(--muted-foreground)"
const GRID = "var(--border)"

const tick = { fontSize: 11, fill: MUTED }

function Frame({ children, note }: { children: ReactNode; note?: string }) {
	return (
		<div className="rounded-xl border border-border bg-card p-3 sm:p-4">
			{children}
			{note ? (
				<p className="mt-2 text-xs text-muted-foreground">{note}</p>
			) : null}
		</div>
	)
}

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<div className="min-w-0 flex-1">
			<div className="text-xs text-muted-foreground">{label}</div>
			<div className="text-lg font-semibold tabular-nums">{value}</div>
		</div>
	)
}

/** Percent value (3 = 3 %) with exactly d decimals, active locale. */
function usePct() {
	const { fmtFixed } = useFormatters()
	return (v: number, d = 1) => fmtFixed(v / 100, d, "percent")
}

/** Price in % of face value for a bond with annual coupon (in %) and market rate (in %). */
export function bondPrice(coupon: number, years: number, rate: number): number {
	const r = rate / 100
	let p = 0
	for (let t = 1; t <= years; t++) p += coupon / (1 + r) ** t
	return p + 100 / (1 + r) ** years
}

/** Yield to maturity (in %) for a price in % of face value, by bisection. */
function ytm(coupon: number, years: number, price: number): number {
	let lo = -5
	let hi = 30
	for (let i = 0; i < 60; i++) {
		const mid = (lo + hi) / 2
		if (bondPrice(coupon, years, mid) > price) lo = mid
		else hi = mid
	}
	return (lo + hi) / 2
}

/** Lesson 1: cash-flow timeline of a 5-year bond, adjustable purchase price. */
export function BondCashflow() {
	const t = useTranslations("tutorial_anleihen.bondCashflow")
	const pct = usePct()
	const { currencyFormat } = useFormatters()
	const [price, setPrice] = useState(100)
	const face = 1000
	const coupon = 30
	const data = [
		{ year: t("purchase"), flow: -price * 10 },
		...[1, 2, 3, 4].map(y => ({
			year: t("yearShort", { year: y }),
			flow: coupon,
		})),
		{ year: t("yearShort", { year: 5 }), flow: coupon + face },
	]
	const total = coupon * 5 + face - price * 10
	const y = ytm(3, 5, price)
	return (
		<Frame note={t("note", { face: currencyFormat.format(face) })}>
			<div className="h-52 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={data}
						margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} vertical={false} />
						<XAxis dataKey="year" tick={tick} />
						<YAxis tick={tick} width={44} />
						<Bar dataKey="flow" radius={3}>
							{data.map(d => (
								<Cell key={d.year} fill={d.flow < 0 ? BAD : GOOD} />
							))}
						</Bar>
					</BarChart>
				</ResponsiveContainer>
			</div>
			<div className="mt-3 flex gap-3">
				<Stat label={t("purchasePrice")} value={pct(price)} />
				<Stat label={t("totalProfit")} value={currencyFormat.format(total)} />
				<Stat label={t("yieldPa")} value={pct(y, 2)} />
			</div>
			<Slider
				className="mt-3"
				aria-label={t("sliderLabel")}
				min={90}
				max={110}
				step={1}
				value={[price]}
				onValueChange={v => setPrice(Array.isArray(v) ? v[0] : v)}
			/>
		</Frame>
	)
}

/** Lesson 2: price of a 10y 3% bond as a function of the market rate. */
export function RatePriceCurve() {
	const t = useTranslations("tutorial_anleihen.ratePriceCurve")
	const pct = usePct()
	const { fmtDecimal } = useFormatters()
	const [rate, setRate] = useState(3)
	const data = Array.from({ length: 33 }, (_, i) => {
		const r = i * 0.25
		return { r, p: bondPrice(3, 10, r) }
	})
	const p = bondPrice(3, 10, rate)
	const diff = p - 100
	return (
		<Frame note={t("note")}>
			<div className="h-52 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<LineChart
						data={data}
						margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} vertical={false} />
						<XAxis
							dataKey="r"
							type="number"
							domain={[0, 8]}
							ticks={[0, 2, 4, 6, 8]}
							tick={tick}
							tickFormatter={v => pct(v, 0)}
						/>
						<YAxis domain={[60, 130]} tick={tick} width={36} />
						<Line
							dataKey="p"
							stroke={NEUTRAL}
							strokeWidth={2}
							dot={false}
							isAnimationActive={false}
						/>
						<ReferenceDot
							x={rate}
							y={p}
							r={6}
							fill={diff < -0.05 ? BAD : diff > 0.05 ? GOOD : NEUTRAL}
							stroke="none"
						/>
					</LineChart>
				</ResponsiveContainer>
			</div>
			<div className="mt-3 flex gap-3">
				<Stat label={t("marketRate")} value={pct(rate)} />
				<Stat label={t("price")} value={fmtDecimal(p) ?? ""} />
				<Stat label={t("priceChange")} value={pct(diff)} />
			</div>
			<Slider
				className="mt-3"
				aria-label={t("sliderLabel")}
				min={0}
				max={8}
				step={0.25}
				value={[rate]}
				onValueChange={v => setRate(Array.isArray(v) ? v[0] : v)}
			/>
		</Frame>
	)
}

/** Lesson 2: price change for +1 percentage point by maturity (3% coupon, from 3% to 4%). */
export function DurationBars() {
	const t = useTranslations("tutorial_anleihen.durationBars")
	const pct = usePct()
	const data = [2, 5, 10, 20, 30].map(n => ({
		n: t("years", { n }),
		chg: (bondPrice(3, n, 4) / bondPrice(3, n, 3) - 1) * 100,
	}))
	return (
		<Frame note={t("note")}>
			<div className="h-48 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={data}
						margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} vertical={false} />
						<XAxis dataKey="n" tick={tick} />
						<YAxis tick={tick} width={40} tickFormatter={v => pct(v, 0)} />
						<Bar
							dataKey="chg"
							fill={BAD}
							radius={3}
							isAnimationActive={false}
						/>
					</BarChart>
				</ResponsiveContainer>
			</div>
		</Frame>
	)
}

/** Lesson 2: rough 2022 returns (ca., rounded). */
export function Crash2022() {
	const t = useTranslations("tutorial_anleihen.crash2022")
	const pct = usePct()
	const data = [
		{ name: t("govLong"), v: -25 },
		{ name: t("bondsAll"), v: -17 },
		{ name: t("stocksWorld"), v: -13 },
		{ name: t("savings"), v: 0.5 },
	]
	return (
		<Frame note={t("note")}>
			<div className="h-52 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={data}
						layout="vertical"
						margin={{ top: 4, right: 12, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} horizontal={false} />
						<XAxis
							type="number"
							domain={[-30, 5]}
							tick={tick}
							tickFormatter={v => pct(v, 0)}
						/>
						<YAxis type="category" dataKey="name" tick={tick} width={104} />
						<Bar dataKey="v" radius={3} isAnimationActive={false}>
							{data.map(d => (
								<Cell key={d.name} fill={d.v < 0 ? BAD : GOOD} />
							))}
						</Bar>
					</BarChart>
				</ResponsiveContainer>
			</div>
		</Frame>
	)
}

const IG = new Set(["AAA", "AA", "A", "BBB"])

/** Lesson 3: typical yield premium by rating bucket (illustrative, ca.). */
export function SpreadBars() {
	const t = useTranslations("tutorial_anleihen.spreadBars")
	const data = [
		{ r: "AAA", v: 0 },
		{ r: "AA", v: 0.3 },
		{ r: "A", v: 0.6 },
		{ r: "BBB", v: 1.2 },
		{ r: "BB", v: 2.5 },
		{ r: "B", v: 4.5 },
		{ r: "CCC", v: 9 },
	]
	return (
		<Frame note={t("note")}>
			<div className="h-48 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={data}
						margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} vertical={false} />
						<XAxis dataKey="r" tick={tick} />
						<YAxis tick={tick} width={40} tickFormatter={v => `${v}`} />
						<Bar dataKey="v" radius={3} isAnimationActive={false}>
							{data.map(d => (
								<Cell key={d.r} fill={IG.has(d.r) ? GOOD : BAD} />
							))}
						</Bar>
					</BarChart>
				</ResponsiveContainer>
			</div>
			<p className="mt-1 text-xs text-muted-foreground">{t("legend")}</p>
		</Frame>
	)
}

const STOCK_RET = 7
const BOND_RET = 3
const STOCK_WORST = -35
const BOND_WORST = -15

/** Lesson 4: stock/bond mix, expected return vs. worst year (simplified). */
export function MixSlider() {
	const t = useTranslations("tutorial_anleihen.mixSlider")
	const pct = usePct()
	const [w, setW] = useState(60)
	const at = (s: number) => ({
		s,
		ret: (s * STOCK_RET + (100 - s) * BOND_RET) / 100,
		worst: (s * STOCK_WORST + (100 - s) * BOND_WORST) / 100,
	})
	const data = Array.from({ length: 11 }, (_, i) => at(i * 10))
	const cur = at(w)
	return (
		<Frame note={t("note")}>
			<div className="h-52 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<LineChart
						data={data}
						margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} vertical={false} />
						<XAxis
							dataKey="s"
							type="number"
							domain={[0, 100]}
							ticks={[0, 25, 50, 75, 100]}
							tick={tick}
							tickFormatter={v => pct(v, 0)}
						/>
						<YAxis
							domain={[-40, 10]}
							tick={tick}
							width={40}
							tickFormatter={v => `${v}`}
						/>
						<Line
							dataKey="ret"
							stroke={GOOD}
							strokeWidth={2}
							dot={false}
							isAnimationActive={false}
						/>
						<Line
							dataKey="worst"
							stroke={BAD}
							strokeWidth={2}
							dot={false}
							isAnimationActive={false}
						/>
						<ReferenceDot x={w} y={cur.ret} r={5} fill={GOOD} stroke="none" />
						<ReferenceDot x={w} y={cur.worst} r={5} fill={BAD} stroke="none" />
					</LineChart>
				</ResponsiveContainer>
			</div>
			<div className="mt-3 flex gap-3">
				<Stat label={t("stocksBonds")} value={`${w} / ${100 - w}`} />
				<Stat label={t("expected")} value={pct(cur.ret)} />
				<Stat label={t("worstYear")} value={pct(cur.worst)} />
			</div>
			<Slider
				className="mt-3"
				aria-label={t("sliderLabel")}
				min={0}
				max={100}
				step={5}
				value={[w]}
				onValueChange={v => setW(Array.isArray(v) ? v[0] : v)}
			/>
			<p className="mt-2 text-xs text-muted-foreground">{t("legend")}</p>
		</Frame>
	)
}
