"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import {
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	Line,
	LineChart,
	ReferenceLine,
	ResponsiveContainer,
	Scatter,
	ScatterChart,
	XAxis,
	YAxis,
} from "recharts"
import { Slider } from "@/components/ui/slider"
import {
	BAD,
	Frame,
	first,
	GOOD,
	GRID,
	Labeled,
	NEUTRAL,
	Stat,
	tick,
	useNum,
} from "./shared"

/** Lesson 1: +r % then -r %: the arithmetic mean is 0, the wealth is not. */
export function WealthPaths() {
	const t = useTranslations("tutorial_portfolio.wealthPaths")
	const { num, pct } = useNum()
	const [r, setR] = useState(30)
	const up = 100 * (1 + r / 100)
	const down = up * (1 - r / 100)
	const geo = (Math.sqrt((1 + r / 100) * (1 - r / 100)) - 1) * 100
	const data = [
		{ s: t("start"), v: 100 },
		{ s: `+${pct(r, 0)}`, v: up },
		{ s: `-${pct(r, 0)}`, v: down },
	]
	return (
		<Frame note={t("note")}>
			<div className="h-44 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={data}
						margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} vertical={false} />
						<XAxis dataKey="s" tick={tick} />
						<YAxis domain={[0, 200]} tick={tick} width={32} />
						<ReferenceLine y={100} stroke={GRID} strokeDasharray="4 4" />
						<Bar dataKey="v" radius={[4, 4, 0, 0]} isAnimationActive={false}>
							{data.map((d, i) => (
								<Cell
									key={d.s}
									fill={i === 2 ? (down < 100 ? BAD : GOOD) : NEUTRAL}
								/>
							))}
						</Bar>
					</BarChart>
				</ResponsiveContainer>
			</div>
			<div className="mt-3 flex gap-3">
				<Stat label={t("arithmetic")} value={pct(0)} />
				<Stat label={t("finalValue")} value={num(down, 1)} />
				<Stat label={t("geometric")} value={pct(geo)} />
			</div>
			<Labeled label={t("sliderLabel", { value: pct(r, 0) })}>
				<Slider
					aria-label={t("sliderAria")}
					min={0}
					max={80}
					step={5}
					value={[r]}
					onValueChange={v => setR(first(v))}
				/>
			</Labeled>
		</Frame>
	)
}

/** Lesson 1: sqrt(t) scaling of volatility from daily 1 %. */
export function SqrtTime() {
	const t = useTranslations("tutorial_portfolio.sqrtTime")
	const { pct } = useNum()
	const data = [
		{ h: t("day"), d: 1, s: 1 },
		{ h: t("week"), d: 5, s: Math.sqrt(5) },
		{ h: t("month"), d: 21, s: Math.sqrt(21) },
		{ h: t("year"), d: 252, s: Math.sqrt(252) },
	]
	return (
		<Frame note={t("note")}>
			<div className="h-44 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={data}
						margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} vertical={false} />
						<XAxis dataKey="h" tick={tick} />
						<YAxis tick={tick} width={32} tickFormatter={v => pct(v, 0)} />
						<Bar
							dataKey="s"
							fill={NEUTRAL}
							radius={[4, 4, 0, 0]}
							isAnimationActive={false}
						/>
					</BarChart>
				</ResponsiveContainer>
			</div>
		</Frame>
	)
}

/** Deterministic standard-normal-ish samples, orthogonalised so the correlation is exact. */
function buildBase(n: number) {
	let seed = 12345
	const rnd = () => {
		seed = (seed * 1664525 + 1013904223) % 4294967296
		return (seed + 1) / 4294967297
	}
	const gauss = () =>
		Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd())
	const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
	const norm = (a: number[]) => {
		const m = mean(a)
		const c = a.map(v => v - m)
		const sd = Math.sqrt(c.reduce((s, v) => s + v * v, 0) / (a.length - 1))
		return c.map(v => v / sd)
	}
	const x = norm(Array.from({ length: n }, gauss))
	const z0 = norm(Array.from({ length: n }, gauss))
	const dot = x.reduce((s, v, i) => s + v * (z0[i] as number), 0) / (n - 1)
	const z = norm(z0.map((v, i) => v - dot * (x[i] as number)))
	return { x, z }
}
const BASE = buildBase(60)

/** Lesson 2: scatter of two returns for an adjustable correlation. */
export function CorrelationScatter() {
	const t = useTranslations("tutorial_portfolio.correlationScatter")
	const { num } = useNum()
	const [rho, setRho] = useState(0.6)
	const k = Math.sqrt(1 - rho * rho)
	const data = BASE.x.map((x, i) => ({
		a: 8 + 10 * x,
		b: 8 + 10 * (rho * x + k * (BASE.z[i] as number)),
	}))
	const color = rho > 0.05 ? GOOD : rho < -0.05 ? BAD : NEUTRAL
	return (
		<Frame note={t("note")}>
			<div className="h-56 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<ScatterChart margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
						<CartesianGrid stroke={GRID} />
						<XAxis
							dataKey="a"
							type="number"
							domain={[-30, 45]}
							ticks={[-20, 0, 20, 40]}
							tick={tick}
							name="A"
						/>
						<YAxis
							dataKey="b"
							type="number"
							domain={[-30, 45]}
							ticks={[-20, 0, 20, 40]}
							tick={tick}
							width={32}
							name="B"
						/>
						<ReferenceLine x={8} stroke={GRID} />
						<ReferenceLine y={8} stroke={GRID} />
						<Scatter data={data} fill={color} isAnimationActive={false} />
					</ScatterChart>
				</ResponsiveContainer>
			</div>
			<div className="mt-3 flex gap-3">
				<Stat label={t("correlation")} value={num(rho, 2)} />
				<Stat label={t("covariance")} value={num(rho * 100, 0)} />
			</div>
			<Labeled label={t("sliderLabel")}>
				<Slider
					aria-label={t("sliderAria")}
					min={-1}
					max={1}
					step={0.05}
					value={[rho]}
					onValueChange={v => setRho(first(v))}
				/>
			</Labeled>
		</Frame>
	)
}

/** Lesson 3: Sharpe ratios of three funds. */
export function SharpeBars() {
	const t = useTranslations("tutorial_portfolio.sharpeBars")
	const { num } = useNum()
	const rf = 2
	const funds = [
		{ n: "A", r: 8, s: 12 },
		{ n: "B", r: 12, s: 20 },
		{ n: "C", r: 10, s: 10 },
	].map(f => ({ ...f, sharpe: (f.r - rf) / f.s }))
	return (
		<Frame note={t("note")}>
			<div className="h-44 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart
						data={funds}
						margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} vertical={false} />
						<XAxis
							dataKey="n"
							tick={tick}
							tickFormatter={v => t("fund", { name: String(v) })}
						/>
						<YAxis domain={[0, 1]} tick={tick} width={32} />
						<Bar
							dataKey="sharpe"
							radius={[4, 4, 0, 0]}
							isAnimationActive={false}
						>
							{funds.map(f => (
								<Cell key={f.n} fill={f.sharpe > 0.6 ? GOOD : NEUTRAL} />
							))}
						</Bar>
					</BarChart>
				</ResponsiveContainer>
			</div>
			<div className="mt-3 flex gap-3">
				{funds.map(f => (
					<Stat
						key={f.n}
						label={t("sharpe", { name: f.n })}
						value={num(f.sharpe, 2)}
					/>
				))}
			</div>
		</Frame>
	)
}

/** Lesson 3: asset return vs market return for an adjustable beta. */
export function BetaLine() {
	const t = useTranslations("tutorial_portfolio.betaLine")
	const { num, pct } = useNum()
	const [beta, setBeta] = useState(1.5)
	const data = [-10, -5, 0, 5, 10].map(m => ({ m, market: m, asset: beta * m }))
	return (
		<Frame note={t("note")}>
			<div className="h-52 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<LineChart
						data={data}
						margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
					>
						<CartesianGrid stroke={GRID} />
						<XAxis
							dataKey="m"
							type="number"
							domain={[-10, 10]}
							ticks={[-10, -5, 0, 5, 10]}
							tick={tick}
							tickFormatter={v => pct(v, 0)}
						/>
						<YAxis
							domain={[-20, 20]}
							ticks={[-20, -10, 0, 10, 20]}
							tick={tick}
							width={36}
						/>
						<Line
							dataKey="market"
							stroke="var(--muted-foreground)"
							strokeDasharray="5 4"
							dot={false}
							isAnimationActive={false}
						/>
						<Line
							dataKey="asset"
							stroke={beta > 1 ? BAD : beta < 1 ? GOOD : NEUTRAL}
							strokeWidth={2.5}
							dot={false}
							isAnimationActive={false}
						/>
					</LineChart>
				</ResponsiveContainer>
			</div>
			<div className="mt-3 flex gap-3">
				<Stat label={t("beta")} value={num(beta, 2)} />
				<Stat
					label={t("market10")}
					value={t("stockValue", { value: pct(beta * 10) })}
				/>
			</div>
			<Labeled label={t("sliderLabel")}>
				<Slider
					aria-label={t("sliderAria")}
					min={-0.5}
					max={2}
					step={0.1}
					value={[beta]}
					onValueChange={v => setBeta(first(v))}
				/>
			</Labeled>
		</Frame>
	)
}
