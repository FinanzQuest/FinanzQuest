import { connection } from "next/server"
import { Suspense } from "react"
import { PageShell } from "@/components/page_shell"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient } from "@/lib/auth"
import type { ScenarioStatus } from "../../scenarios/_lib/scenario_types"
import { getRunCounts, requireAdmin } from "./_lib/admin_db"
import { ScenariosTable } from "./scenarios_table"

export default function Page() {
	return (
		<PageShell>
			<h1 className="text-2xl font-bold">Szenarien-Editor</h1>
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
	const [{ data, error }, runCount] = await Promise.all([
		db
			.from("scenarios")
			.select("id, title, asset_id, status, updated_at")
			.order("id", { ascending: false })
			.limit(200),
		getRunCounts(db),
	])
	if (error) {
		return (
			<p className="text-muted-foreground">
				Die Szenarien konnten nicht geladen werden.
			</p>
		)
	}
	const scenarios = data ?? []
	const assetIds = [...new Set(scenarios.map(s => s.asset_id))]
	const client = await getServerClient()
	const { data: assets } =
		assetIds.length > 0
			? await client
					.schema("api")
					.from("assets")
					.select("id, symbol")
					.in("id", assetIds)
			: { data: [] }
	const symbolById = new Map((assets ?? []).map(a => [a.id, a.symbol]))

	return (
		<ScenariosTable
			data={scenarios.map(s => ({
				id: s.id,
				title: s.title,
				status: s.status as ScenarioStatus,
				symbol: symbolById.get(s.asset_id) ?? null,
				runs: runCount.get(s.id) ?? 0,
				updated_at: s.updated_at,
			}))}
		/>
	)
}
