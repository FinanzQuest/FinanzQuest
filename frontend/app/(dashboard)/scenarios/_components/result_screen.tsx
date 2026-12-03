"use client"

import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState } from "react"
import {
	CartesianGrid,
	Line,
	LineChart,
	ResponsiveContainer,
	XAxis,
	YAxis,
} from "recharts"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { currencyFormatFixedLength } from "@/lib/cash_display_string"
import { localized } from "@/lib/localized"
import { useFormatters } from "@/lib/use_formatters"
import type { ScenarioFinish, ScenarioResult } from "../_lib/scenario_types"
import { finishScenario } from "../actions"

/** Scores the run once on mount (idempotent) and credits rewards to the active depot. */
export function ResultScreen({
	runId,
	title,
}: {
	runId: number
	title: string
}) {
	const t = useTranslations("scenarios.result")
	const locale = useLocale()
	const { dayFormat, signedPercentFormat } = useFormatters()
	const [data, setData] = useState<{
		finish: ScenarioFinish
		result: ScenarioResult
	} | null>(null)
	const [error, setError] = useState<string | null>(null)
	const started = useRef(false)

	const load = useCallback(() => {
		setError(null)
		finishScenario(runId).then(({ res, error }) => {
			if (res) setData(res)
			else setError(error)
		})
	}, [runId])

	useEffect(() => {
		if (started.current) return
		started.current = true
		load()
	}, [load])

	if (error) {
		return (
			<div className="mx-auto flex max-w-3xl flex-col items-start gap-3 p-4 md:p-8">
				<p role="alert" className="text-destructive">
					{error}
				</p>
				<Button onClick={load}>{t("retry")}</Button>
			</div>
		)
	}
	if (!data) return <Skeleton className="m-4 h-96" />

	const { finish, result } = data
	const ahead = result.return - result.benchmark_return

	return (
		<div className="mx-auto flex max-w-4xl flex-col gap-4 p-4 md:p-8">
			<header>
				<h1 className="text-2xl font-semibold">{t("heading", { title })}</h1>
				<p className="text-muted-foreground">{t("reached")}</p>
			</header>

			<div className="grid gap-3 md:grid-cols-3">
				<Metric
					label={t("yourResult")}
					value={signedPercentFormat.format(result.return)}
					sub={currencyFormatFixedLength.format(result.final_value)}
					tone={result.return >= 0 ? "win" : "loss"}
				/>
				<Metric
					label={t("buyHold")}
					value={signedPercentFormat.format(result.benchmark_return)}
					sub={currencyFormatFixedLength.format(result.benchmark_final_value)}
					tone={result.benchmark_return >= 0 ? "win" : "loss"}
				/>
				<Metric
					label={t("score")}
					value={`${Math.round(result.strategy_score * 100)} %`}
					sub={t("scoreSub")}
				/>
			</div>

			<p>{ahead >= 0 ? t("ahead") : t("behind")}</p>

			<Card>
				<CardHeader>
					<CardTitle>{t("comparisonTitle")}</CardTitle>
				</CardHeader>
				<CardContent>
					<div
						className="h-64 w-full"
						role="img"
						aria-label={t("comparisonAria")}
					>
						<ResponsiveContainer width="100%" height="100%">
							<LineChart data={result.series}>
								<CartesianGrid strokeDasharray="3 3" opacity={0.3} />
								<XAxis
									dataKey="tstamp"
									tick={{ fontSize: 11 }}
									minTickGap={40}
									tickFormatter={(t: string) => dayFormat.format(new Date(t))}
								/>
								<YAxis
									width={64}
									domain={["auto", "auto"]}
									tick={{ fontSize: 11 }}
									tickFormatter={(v: number) =>
										currencyFormatFixedLength.format(v)
									}
								/>
								<Line
									dataKey="value"
									name={t("seriesYou")}
									stroke="var(--primary)"
									strokeWidth={2}
									dot={false}
									isAnimationActive={false}
								/>
								<Line
									dataKey="benchmark"
									name={t("seriesBenchmark")}
									stroke="var(--muted-foreground)"
									strokeDasharray="4 4"
									dot={false}
									isAnimationActive={false}
								/>
							</LineChart>
						</ResponsiveContainer>
					</div>
					<p className="mt-2 text-xs text-muted-foreground">{t("legend")}</p>
				</CardContent>
			</Card>

			{result.rules.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>{t("feedbackTitle")}</CardTitle>
					</CardHeader>
					<CardContent>
						<ul className="flex flex-col gap-3">
							{result.rules.map(r => (
								<li key={r.rule_id} className="flex items-start gap-3 text-sm">
									<Badge variant={r.passed ? "secondary" : "destructive"}>
										{r.passed ? t("passed") : t("failed")}
									</Badge>
									<div>
										<div className="text-xs text-muted-foreground">
											{dayFormat.format(new Date(r.from_date))} –{" "}
											{dayFormat.format(new Date(r.to_date))}
										</div>
										<p>{localized(r, "feedback", locale)}</p>
									</div>
								</li>
							))}
						</ul>
					</CardContent>
				</Card>
			)}

			<Card>
				<CardHeader>
					<CardTitle>{t("rewardsTitle")}</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-2 text-sm">
					{finish.earned.length === 0 && result.rewards.length === 0 && (
						<p className="text-muted-foreground">{t("noRewards")}</p>
					)}
					{finish.earned.length > 0 && (
						<p>
							{t("newlyEarned", {
								list: finish.earned
									.map(
										e =>
											`${e.kind === "bonus" ? t("kindBonus") : t("kindBase")} ${currencyFormatFixedLength.format(Number(e.amount))}`
									)
									.join(", "),
							})}
						</p>
					)}
					{Number(finish.paid_amount) > 0 && (
						<p>
							{t("paid", {
								amount: currencyFormatFixedLength.format(
									Number(finish.paid_amount)
								),
							})}
						</p>
					)}
					{Number(finish.pending_amount) > 0 && (
						<p className="text-muted-foreground">
							{t("pending", {
								amount: currencyFormatFixedLength.format(
									Number(finish.pending_amount)
								),
							})}
						</p>
					)}
				</CardContent>
			</Card>

			<div className="flex flex-wrap gap-2">
				<Link
					href="/scenarios"
					className={buttonVariants({ variant: "default" })}
				>
					{t("more")}
				</Link>
				<Link href="/" className={buttonVariants({ variant: "outline" })}>
					{t("toDepot")}
				</Link>
			</div>
		</div>
	)
}

function Metric({
	label,
	value,
	sub,
	tone,
}: {
	label: string
	value: string
	sub: string
	tone?: "win" | "loss"
}) {
	return (
		<Card>
			<CardContent className="flex flex-col gap-1">
				<div className="text-xs text-muted-foreground">{label}</div>
				<div
					className={`text-2xl font-semibold tabular-nums ${tone === "win" ? "text-win" : tone === "loss" ? "text-loss" : ""}`}
				>
					{value}
				</div>
				<div className="text-xs text-muted-foreground tabular-nums">{sub}</div>
			</CardContent>
		</Card>
	)
}
