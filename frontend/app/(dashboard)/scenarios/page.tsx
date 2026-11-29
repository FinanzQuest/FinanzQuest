import Link from "next/link"
import { connection } from "next/server"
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
import { dayFormat } from "@/lib/util"
import { scenarioClient } from "./_lib/db_types"

export default function Page() {
	return (
		<main className="h-full w-full overflow-y-auto">
			<div className="mx-auto flex max-w-5xl flex-col gap-6 p-4 md:p-8">
				<header className="flex flex-col gap-1">
					<h1 className="text-2xl font-semibold">Szenarien</h1>
					<p className="text-muted-foreground">
						Erlebe echte Marktphasen im Zeitraffer und entscheide selbst, wann
						Du kaufst oder verkaufst. Alles mit virtuellem Geld.
					</p>
				</header>
				<Suspense fallback={<Skeleton className="h-48 w-full" />}>
					<Catalog />
				</Suspense>
			</div>
		</main>
	)
}

async function Catalog() {
	// per user: the auth client reads the clock before the cookies
	await connection()
	const auth = await getServerClient()
	const { user } = await getUser()
	const client = scenarioClient(auth)
	const [scenarios, runs, rewards] = await Promise.all([
		client
			.from("scenarios")
			.select(
				"id, title, summary, start_date, end_date, reward_virtual_cash, bonus_virtual_cash"
			)
			.eq("status", "published")
			.order("id"),
		client
			.from("scenario_runs")
			.select("id, scenario_id, status, strategy_score")
			// admins can read every run: only the own ones count
			.eq("user_id", user?.id ?? "")
			// running, or finished lazily without score/rewards yet
			.in("status", ["running", "finished"])
			.is("strategy_score", null)
			.order("id"),
		client
			.from("scenario_rewards")
			.select("scenario_id, kind, virtual_amount, paid_at"),
	])

	if (scenarios.error) {
		return (
			<p className="text-muted-foreground">
				Die Szenarien konnten nicht geladen werden.
			</p>
		)
	}
	const list = scenarios.data ?? []
	if (list.length === 0) {
		return (
			<p className="text-muted-foreground">Noch keine Szenarien verfügbar.</p>
		)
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
							<CardTitle>{s.title}</CardTitle>
							<CardDescription>
								{dayFormat.format(new Date(s.start_date))} –{" "}
								{dayFormat.format(new Date(s.end_date))}
							</CardDescription>
						</CardHeader>
						<CardContent className="flex flex-col gap-3">
							<p>{s.summary}</p>
							<div className="flex flex-wrap gap-2">
								{earned.map(r => (
									<Badge key={r.kind} variant="secondary">
										{r.kind === "bonus" ? "Bonus" : "Belohnung"} erhalten:{" "}
										{currencyFormat.format(Number(r.virtual_amount))}
										{r.paid_at ? "" : " (ausstehend)"}
									</Badge>
								))}
								{earned.length === 0 && Number(s.reward_virtual_cash) > 0 && (
									<Badge variant="outline">
										Belohnung bis{" "}
										{currencyFormat.format(
											Number(s.reward_virtual_cash) +
												Number(s.bonus_virtual_cash)
										)}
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
									? "Ansehen"
									: run.status === "running"
										? "Fortsetzen"
										: "Ergebnis ansehen"}
							</Link>
						</CardFooter>
					</Card>
				)
			})}
		</div>
	)
}
