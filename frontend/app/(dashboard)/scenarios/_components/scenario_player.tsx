"use client"

import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	useTransition,
} from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { currencyFormatFixedLength } from "@/lib/cash_display_string"
import { localized } from "@/lib/localized"
import { useFormatters } from "@/lib/use_formatters"
import type { ScenarioDay, ScenarioState } from "../_lib/scenario_types"
import {
	abandonScenario,
	fetchScenarioState,
	setScenarioPaused,
} from "../actions"
import { NewsFeed } from "./news_feed"
import { ReplayChart } from "./replay_chart"
import { ResultScreen } from "./result_screen"
import { TradePanel } from "./trade_panel"

export function ScenarioPlayer({
	title,
	initial,
}: {
	title: string
	initial: ScenarioState
}) {
	const t = useTranslations("scenarios.player")
	const locale = useLocale()
	const { dayFormat, signedPercentFormat } = useFormatters()
	const router = useRouter()
	const [run, setRun] = useState(initial.run)
	const [days, setDays] = useState<ScenarioDay[]>(initial.days)
	const [trades, setTrades] = useState(initial.trades)
	const [events, setEvents] = useState(initial.events)
	const [error, setError] = useState<string | null>(null)
	const [confirmAbandon, setConfirmAbandon] = useState(false)
	const [pending, startTransition] = useTransition()
	const lastIndex = useRef(
		initial.days.length ? initial.days[initial.days.length - 1].day_index : -1
	)

	// one refresh at a time: overlapping polls would append the same days twice
	const inFlight = useRef<Promise<void> | null>(null)

	const refresh = useCallback(() => {
		if (inFlight.current) return inFlight.current
		const p = (async () => {
			const { res, error } = await fetchScenarioState(
				run.id,
				lastIndex.current >= 0 ? lastIndex.current : null
			)
			if (!res) {
				setError(error)
				return
			}
			setError(null)
			if (res.days.length) {
				lastIndex.current = Math.max(
					lastIndex.current,
					res.days[res.days.length - 1].day_index
				)
				setDays(prev => {
					const seen = new Set(prev.map(d => d.day_index))
					return [...prev, ...res.days.filter(d => !seen.has(d.day_index))]
				})
			}
			setRun(res.run)
			setTrades(res.trades)
			setEvents(res.events)
		})().finally(() => {
			inFlight.current = null
		})
		inFlight.current = p
		return p
	}, [run.id])

	const localEvents = useMemo(
		() =>
			events.map(e => ({
				...e,
				title: localized(e, "title", locale),
				body: localized(e, "body", locale),
			})),
		[events, locale]
	)

	const running = run.status === "running"
	const intervalMs = Math.max(run.seconds_per_day, 1) * 1000

	// poll while the clock runs; a paused run does not advance
	useEffect(() => {
		if (!running || run.paused) return
		const t = setInterval(refresh, intervalMs)
		return () => clearInterval(t)
	}, [running, run.paused, intervalMs, refresh])

	const togglePause = useCallback(() => {
		startTransition(async () => {
			const { error } = await setScenarioPaused(run.id, !run.paused)
			if (error) {
				setError(error)
				return
			}
			await refresh()
		})
	}, [run.id, run.paused, refresh])

	useEffect(() => {
		if (!running) return
		const onKey = (e: KeyboardEvent) => {
			if (e.code !== "Space" || e.repeat) return
			const el = e.target as HTMLElement | null
			if (el?.closest("input, textarea, select, button, [role=tab]")) return
			e.preventDefault()
			togglePause()
		}
		window.addEventListener("keydown", onKey)
		return () => window.removeEventListener("keydown", onKey)
	}, [running, togglePause])

	if (run.status === "finished") {
		return <ResultScreen runId={run.id} title={title} />
	}

	const current = days[days.length - 1]
	const start = days[0]?.close
	const change = start ? Number(run.close) / Number(start) - 1 : 0
	const atEnd = run.day_index >= run.last_day_index

	return (
		<div className="mx-auto flex max-w-6xl flex-col gap-4 p-4 md:p-8">
			<header className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-xl font-semibold">{title}</h1>
					<p className="text-sm text-muted-foreground">
						{current ? dayFormat.format(new Date(current.tstamp)) : ""} ·{" "}
						{t("dayOf", { day: run.day_index, last: run.last_day_index })}
					</p>
				</div>
				<div className="flex items-center gap-2">
					<Button
						variant={run.paused ? "default" : "outline"}
						onClick={togglePause}
						disabled={pending || atEnd}
						aria-keyshortcuts="Space"
					>
						{run.paused ? t("resume") : t("pause")}
					</Button>
					{confirmAbandon ? (
						<Button
							variant="destructive"
							onClick={() =>
								startTransition(async () => {
									const { error } = await abandonScenario(run.id)
									if (error) setError(error)
									else router.push("/scenarios")
								})
							}
						>
							{t("confirmAbandon")}
						</Button>
					) : (
						<Button variant="ghost" onClick={() => setConfirmAbandon(true)}>
							{t("abandon")}
						</Button>
					)}
				</div>
			</header>

			{error && (
				<p role="alert" className="text-sm text-destructive">
					{error}
				</p>
			)}

			<div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
				<div className="grid gap-4 xl:grid-cols-[1fr_18rem]">
					<Card>
						<CardContent className="flex flex-col gap-3">
							<div className="flex items-end justify-between gap-2">
								<div>
									<div className="text-xs text-muted-foreground">
										{t("portfolioValue")}
									</div>
									<div className="text-2xl font-semibold tabular-nums">
										{currencyFormatFixedLength.format(
											Number(run.portfolio_value)
										)}
									</div>
								</div>
								<div className="text-right text-sm tabular-nums">
									<div className="text-xs text-muted-foreground">
										{t("priceSinceStart")}
									</div>
									<div
										className={
											change >= 0
												? "text-win font-medium"
												: "text-loss font-medium"
										}
									>
										{signedPercentFormat.format(change)}
									</div>
								</div>
							</div>
							<ReplayChart
								days={days}
								trades={trades}
								events={localEvents}
								lastDayIndex={run.last_day_index}
							/>
							{run.paused && (
								<p className="text-xs text-muted-foreground">
									{t("pausedHint")}
								</p>
							)}
						</CardContent>
					</Card>
					<NewsFeed
						events={localEvents}
						days={days}
						className="xl:max-h-[32rem]"
					/>
				</div>
				<TradePanel run={run} onTraded={refresh} />
			</div>
		</div>
	)
}
