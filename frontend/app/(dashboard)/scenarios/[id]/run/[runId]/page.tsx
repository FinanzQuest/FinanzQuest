import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient } from "@/lib/auth"
import { ScenarioPlayer } from "../../../_components/scenario_player"
import { scenarioClient } from "../../../_lib/db_types"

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

	const db = scenarioClient(await getServerClient())
	const state = await db.rpc("get_scenario_state", {
		p_run_id: runId,
		p_after_index: null,
	})
	if (state.error || !state.data) notFound()
	if (state.data.run.scenario_id !== Number(id)) notFound()
	if (state.data.run.status === "abandoned") redirect("/scenarios")

	const { data: scenario } = await db
		.from("scenarios")
		.select("id, title")
		.eq("id", state.data.run.scenario_id)
		.maybeSingle()

	return (
		<ScenarioPlayer
			title={scenario?.title ?? "Szenario"}
			initial={state.data}
		/>
	)
}
