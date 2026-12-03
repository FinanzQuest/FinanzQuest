import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"
import { getLocale, getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient } from "@/lib/auth"
import { localized } from "@/lib/localized"
import { ScenarioPlayer } from "../../../_components/scenario_player"
import type { ScenarioState } from "../../../_lib/scenario_types"

type Params = Promise<{ id: string; runId: string }>

export default function Page({ params }: { params: Params }) {
	return (
		<div className="h-full w-full overflow-y-auto">
			<Suspense fallback={<Skeleton className="m-4 h-96" />}>
				<Run params={params} />
			</Suspense>
		</div>
	)
}

async function Run({ params }: { params: Params }) {
	// per user: the auth client reads the clock before the cookies
	await connection()
	const t = await getTranslations("scenarios.player")
	const locale = await getLocale()
	const { id, runId: runParam } = await params
	const scenarioId = Number(id)
	const runId = Number(runParam)
	if (!Number.isInteger(scenarioId) || !Number.isInteger(runId)) notFound()

	const db = (await getServerClient()).schema("depots")
	const [state, { data: scenario }] = await Promise.all([
		db.rpc("get_scenario_state", { p_run_id: runId }),
		db
			.from("scenarios")
			.select("id, title, translations")
			.eq("id", scenarioId)
			.maybeSingle(),
	])
	if (state.error || !state.data) notFound()
	const initial = state.data as unknown as ScenarioState
	if (initial.run.scenario_id !== scenarioId) notFound()
	if (initial.run.status === "abandoned") redirect("/scenarios")

	return (
		<ScenarioPlayer
			title={
				scenario ? localized(scenario, "title", locale) : t("fallbackTitle")
			}
			initial={initial}
		/>
	)
}
