import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"
import { PageShell } from "@/components/page_shell"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
import { getServerClient } from "@/lib/auth"
import { dayFormat, numberFormat } from "@/lib/util"
import type { ScenarioStatus } from "../../scenarios/_lib/scenario_types"
import { requireAdmin, STATUS_LABEL } from "./_lib/admin_db"

export default function Page() {
	return (
		<PageShell>
			<header className="flex flex-wrap items-center justify-between gap-3">
				<h1 className="text-2xl font-bold">Szenarien-Editor</h1>
				<Link href="/admin/scenarios/new" className={buttonVariants()}>
					Neues Szenario
				</Link>
			</header>
			<Suspense fallback={<Skeleton className="h-48 w-full" />}>
				<List />
			</Suspense>
		</PageShell>
	)
}

async function List() {
	// per user: the auth client reads the clock before the cookies
	await connection()
	const db = await requireAdmin()
	const { data, error } = await db
		.from("scenarios")
		.select(
			"id, title, asset_id, start_date, end_date, status, published_at, summary, description_md, seconds_per_day, virtual_start_cash, min_return, min_bonus_score, reward_virtual_cash, bonus_virtual_cash, start_exposure"
		)
		.order("id", { ascending: false })
	if (error) {
		return (
			<p className="text-muted-foreground">
				Die Szenarien konnten nicht geladen werden.
			</p>
		)
	}
	const scenarios = data ?? []
	if (scenarios.length === 0) {
		return <p className="text-muted-foreground">Noch keine Szenarien.</p>
	}

	const counts = await db.rpc("scenario_run_counts")
	const runCount = new Map<number, number>(
		(counts.data ?? []).map(c => [c.scenario_id, Number(c.runs)])
	)

	const client = await getServerClient()
	const { data: assets } = await client
		.schema("api")
		.from("assets")
		.select("id, symbol, name")
		.in("id", [...new Set(scenarios.map(s => s.asset_id))])
	const assetById = new Map((assets ?? []).map(a => [a.id, a]))

	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead>Titel</TableHead>
					<TableHead>Wertpapier</TableHead>
					<TableHead>Zeitraum</TableHead>
					<TableHead>Status</TableHead>
					<TableHead className="text-right">Durchläufe</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{scenarios.map(s => (
					<TableRow key={s.id}>
						<TableCell>
							<Link
								href={`/admin/scenarios/${s.id}`}
								className="font-medium hover:underline"
							>
								{s.title}
							</Link>
						</TableCell>
						<TableCell>{assetById.get(s.asset_id)?.symbol ?? "–"}</TableCell>
						<TableCell className="whitespace-nowrap">
							{dayFormat.format(new Date(s.start_date))} –{" "}
							{dayFormat.format(new Date(s.end_date))}
						</TableCell>
						<TableCell>
							<Badge variant={s.status === "published" ? "default" : "outline"}>
								{STATUS_LABEL[s.status as ScenarioStatus]}
							</Badge>
						</TableCell>
						<TableCell className="text-right tabular-nums">
							{numberFormat.format(runCount.get(s.id) ?? 0)}
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	)
}
