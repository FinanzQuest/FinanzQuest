import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient, getUser } from "@/lib/auth"
import { currencyFormat } from "@/lib/cash_display_string"
import { dayFormat, numberFormat } from "@/lib/util"
import { StartButton } from "../_components/start_button"
import { scenarioClient } from "../_lib/db_types"

type Params = Promise<{ id: string }>

export default function Page({ params }: { params: Params }) {
	return (
		<main className="h-full w-full overflow-y-auto">
			<div className="mx-auto flex max-w-3xl flex-col gap-6 p-4 md:p-8">
				<Link
					href="/scenarios"
					className="w-fit text-sm text-muted-foreground hover:text-foreground"
				>
					← Alle Szenarien
				</Link>
				<Suspense fallback={<Skeleton className="h-64 w-full" />}>
					<Intro params={params} />
				</Suspense>
			</div>
		</main>
	)
}

async function Intro({ params }: { params: Params }) {
	// per user: the auth client reads the clock before the cookies
	await connection()
	const id = Number((await params).id)
	if (!Number.isInteger(id)) notFound()

	const client = await getServerClient()
	const { user } = await getUser()
	if (!user) notFound()
	const db = scenarioClient(client)
	const { data: scenario } = await db
		.from("scenarios")
		.select("*")
		.eq("id", id)
		.eq("status", "published")
		.maybeSingle()
	if (!scenario) notFound()

	const [{ data: asset }, { data: run }] = await Promise.all([
		client
			.schema("api")
			.from("assets")
			.select("name")
			.eq("id", scenario.asset_id)
			.maybeSingle(),
		db
			.from("scenario_runs")
			.select("id, scenario_id, status, strategy_score")
			.eq("scenario_id", id)
			// admins can read every run: only the own ones count
			.eq("user_id", user.id)
			// running, or finished lazily without score/rewards yet
			.in("status", ["running", "finished"])
			.is("strategy_score", null)
			.order("id", { ascending: false })
			.limit(1)
			.maybeSingle(),
	])

	const paragraphs = scenario.description_md
		.split(/\n{2,}/)
		.filter(p => p.trim() !== "")

	return (
		<article className="flex flex-col gap-4">
			<header className="flex flex-col gap-1">
				<h1 className="text-2xl font-semibold">{scenario.title}</h1>
				<p className="text-muted-foreground">{scenario.summary}</p>
			</header>
			<dl className="grid grid-cols-2 gap-3 rounded-xl border bg-card p-4 text-sm md:grid-cols-4">
				<Fact label="Wertpapier" value={asset?.name ?? "–"} />
				<Fact
					label="Zeitraum"
					value={`${dayFormat.format(new Date(scenario.start_date))} – ${dayFormat.format(new Date(scenario.end_date))}`}
				/>
				<Fact
					label="Startkapital"
					value={currencyFormat.format(Number(scenario.virtual_start_cash))}
				/>
				<Fact
					label="Tempo"
					value={`${numberFormat.format(Number(scenario.seconds_per_day))} s pro Handelstag`}
				/>
			</dl>
			<div className="flex flex-col gap-3">
				{paragraphs.map(p => (
					<p key={p} className="whitespace-pre-line">
						{p}
					</p>
				))}
			</div>
			<p className="text-sm text-muted-foreground">
				Du handelst nur mit virtuellem Geld. Die Zeit läuft von allein weiter,
				Du kannst jederzeit pausieren. Für ein gutes Ergebnis und eine sinnvolle
				Strategie gibt es virtuelle Belohnungen.
			</p>
			{run ? (
				<Link
					className={buttonVariants({ variant: "default" })}
					href={`/scenarios/${id}/run/${run.id}`}
				>
					{run.status === "running" ? "Fortsetzen" : "Ergebnis ansehen"}
				</Link>
			) : (
				<StartButton scenarioId={id} />
			)}
		</article>
	)
}

function Fact({ label, value }: { label: string; value: string }) {
	return (
		<div>
			<dt className="text-xs text-muted-foreground">{label}</dt>
			<dd className="font-medium">{value}</dd>
		</div>
	)
}
