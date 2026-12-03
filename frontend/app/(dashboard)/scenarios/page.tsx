import Link from "next/link"
import { connection } from "next/server"
import { getLocale, getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient, getUser } from "@/lib/auth"
import { currencyFormat } from "@/lib/cash_display_string"
import { localized } from "@/lib/localized"
import { getServerFormatters } from "@/lib/server_formatters"

export default function Page() {
	return (
		<div className="h-full w-full overflow-y-auto">
			<div className="mx-auto flex max-w-5xl flex-col gap-6 p-4 md:p-8">
				<Suspense fallback={<Skeleton className="h-16 w-full" />}>
					<Heading />
				</Suspense>
				<Suspense fallback={<Skeleton className="h-48 w-full" />}>
					<Catalog />
				</Suspense>
			</div>
		</div>
	)
}

async function Heading() {
	const t = await getTranslations("scenarios.list")
	return (
		<header className="flex flex-col gap-1">
			<h1 className="text-2xl font-semibold">{t("title")}</h1>
			<p className="text-muted-foreground">{t("intro")}</p>
		</header>
	)
}

async function Catalog() {
	// per user: the auth client reads the clock before the cookies
	await connection()
	const auth = await getServerClient()
	const { user } = await getUser()
	const client = auth.schema("depots")
	const t = await getTranslations("scenarios.list")
	const locale = await getLocale()
	const { dayFormat } = await getServerFormatters()
	const [scenarios, runs, rewards] = await Promise.all([
		client
			.from("scenarios")
			.select(
				"id, title, summary, start_date, end_date, reward_virtual_cash, bonus_virtual_cash, translations"
			)
			.eq("status", "published")
			.order("id")
			.limit(200),
		client
			.from("scenario_runs")
			.select("id, scenario_id, status, strategy_score")
			// admins can read every run: only the own ones count
			.eq("user_id", user?.id ?? "")
			// running, or finished lazily without score/rewards yet
			.in("status", ["running", "finished"])
			.is("strategy_score", null)
			.order("id")
			.limit(200),
		client
			.from("scenario_rewards")
			.select("scenario_id, kind, virtual_amount, paid_at")
			.limit(500),
	])

	if (scenarios.error) {
		return <p className="text-muted-foreground">{t("loadError")}</p>
	}
	const list = scenarios.data ?? []
	if (list.length === 0) {
		return <p className="text-muted-foreground">{t("empty")}</p>
	}
	const runByScenario = new Map((runs.data ?? []).map(r => [r.scenario_id, r]))

	return (
		<div className="grid gap-4 md:grid-cols-2">
			{list.map(s => {
				const run = runByScenario.get(s.id)
				const runId = run?.id
				const earned = (rewards.data ?? []).filter(r => r.scenario_id === s.id)
				return (
					<Card key={s.id}>
						<CardHeader>
							<CardTitle>{localized(s, "title", locale)}</CardTitle>
							<CardDescription>
								{dayFormat.format(new Date(s.start_date))} –{" "}
								{dayFormat.format(new Date(s.end_date))}
							</CardDescription>
						</CardHeader>
						<CardContent className="flex flex-col gap-3">
							<p>{localized(s, "summary", locale)}</p>
							<div className="flex flex-wrap gap-2">
								{earned.map(r => (
									<Badge key={r.kind} variant="secondary">
										{t("earned", {
											kind: r.kind,
											amount: currencyFormat.format(Number(r.virtual_amount)),
											paid: r.paid_at ? "true" : "false",
										})}
									</Badge>
								))}
								{earned.length === 0 && Number(s.reward_virtual_cash) > 0 && (
									<Badge variant="outline">
										{t("rewardUpTo", {
											amount: currencyFormat.format(
												Number(s.reward_virtual_cash) +
													Number(s.bonus_virtual_cash)
											),
										})}
									</Badge>
								)}
							</div>
						</CardContent>
						<CardFooter>
							<Link
								className={buttonVariants({
									variant: runId ? "default" : "outline",
								})}
								href={
									runId
										? `/scenarios/${s.id}/run/${runId}`
										: `/scenarios/${s.id}`
								}
							>
								{!run
									? t("view")
									: run.status === "running"
										? t("resume")
										: t("viewResult")}
							</Link>
						</CardFooter>
					</Card>
				)
			})}
		</div>
	)
}
