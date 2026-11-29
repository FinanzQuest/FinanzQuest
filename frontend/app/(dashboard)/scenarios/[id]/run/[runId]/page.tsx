import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient } from "@/lib/auth"
import { ScenarioPlayer } from "../../../_components/scenario_player"
import type { ScenarioState } from "../../../_lib/scenario_types"

type Params = Promise<{ id: string; runId: string }>

export default function Page({ params }: { params: Params }) {
	return (
		<main className="h-full w-full overflow-y-auto">
			<Suspense fallback={<Skeleton className="m-4 h-96" />}>
				<Run params={params} />
			</Suspense>
		</main>
	)
}

async function Run({ params }: { params: Params }) {
	// per user: the auth client reads the clock before the cookies
	await connection()
	const { id, runId: runParam } = await params
	const runId = Number(runParam)
	if (!Number.isInteger(runId)) notFound()

	const db = (await getServerClient()).schema("depots")
	const state = await db.rpc("get_scenario_state", {
		p_run_id: runId,
	})
	if (state.error || !state.data) notFound()
	const initial = state.data as unknown as ScenarioState
	if (initial.run.scenario_id !== Number(id)) notFound()
	if (initial.run.status === "abandoned") redirect("/scenarios")

	const { data: scenario } = await db
		.from("scenarios")
		.select("id, title")
		.eq("id", initial.run.scenario_id)
		.maybeSingle()

	return (
		<ScenarioPlayer title={scenario?.title ?? "Szenario"} initial={initial} />
	)
}
