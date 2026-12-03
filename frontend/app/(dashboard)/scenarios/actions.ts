"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import { z } from "zod"
import { getServerClient } from "@/lib/auth"
import { getActiveDepot } from "@/lib/depots"
import { positiveId } from "@/lib/validation"
import type {
	ScenarioFinish,
	ScenarioResult,
	ScenarioState,
} from "./_lib/scenario_types"

const tradeInputSchema = z.object({
	runId: positiveId,
	side: z.enum(["buy", "sell"]),
	amount: z.number().finite().positive().nullable(),
	units: z.number().finite().positive().nullable(),
})

async function db() {
	return (await getServerClient()).schema("depots")
}

type ActionResult<T> = { res: T; error: null } | { res: null; error: string }

function fail(message: string): { res: null; error: string } {
	return { res: null, error: message }
}

export async function startScenario(
	scenarioId: number
): Promise<ActionResult<{ runId: number }>> {
	const t = await getTranslations("scenarios.actions")
	const parsedId = positiveId.safeParse(scenarioId)
	if (!parsedId.success) return fail(t("invalidScenario"))
	const { data, error } = await (await db()).rpc("start_scenario_run", {
		p_scenario_id: parsedId.data,
	})
	if (error || data === null) {
		switch (error?.code) {
			case "22023":
				return fail(t("scenarioMissing"))
			case "42501":
				return fail(t("loginRequired"))
			case "54000":
				return fail(t("rateLimited"))
			default:
				return fail(t("startFailed"))
		}
	}
	revalidatePath("/scenarios")
	return { res: { runId: Number(data) }, error: null }
}

/** Polled by the player; days come only after `afterIndex`. */
export async function fetchScenarioState(
	runId: number,
	afterIndex: number | null
): Promise<ActionResult<ScenarioState>> {
	const t = await getTranslations("scenarios.actions")
	const parsedRun = positiveId.safeParse(runId)
	const parsedAfter = z.number().int().min(-1).nullable().safeParse(afterIndex)
	if (!parsedRun.success || !parsedAfter.success) {
		return fail(t("invalidState"))
	}
	const { data, error } = await (await db()).rpc("get_scenario_state", {
		p_run_id: parsedRun.data,
		p_after_index: parsedAfter.data ?? undefined,
	})
	if (error || !data) return fail(t("stateFailed"))
	return { res: data as unknown as ScenarioState, error: null }
}

export async function setScenarioPaused(
	runId: number,
	paused: boolean
): Promise<{ error: string | null }> {
	const t = await getTranslations("scenarios.actions")
	const parsedRun = positiveId.safeParse(runId)
	const parsedPaused = z.boolean().safeParse(paused)
	if (!parsedRun.success || !parsedPaused.success)
		return { error: t("generic") }
	const { error } = await (await db()).rpc("set_scenario_paused", {
		p_run_id: parsedRun.data,
		p_paused: parsedPaused.data,
	})
	return { error: error ? t("generic") : null }
}

export async function tradeScenario(input: {
	runId: number
	side: "buy" | "sell"
	/** buy: virtual EUR, null = all cash */
	amount: number | null
	/** sell: units, null = all */
	units: number | null
}): Promise<{ error: string | null }> {
	const t = await getTranslations("scenarios.actions")
	const parsed = tradeInputSchema.safeParse(input)
	if (!parsed.success) {
		return { error: t("invalidAmount") }
	}
	const { runId, side, amount, units } = parsed.data
	const { error } = await (await db()).rpc("trade_scenario", {
		p_run_id: runId,
		p_side: side,
		p_virtual_amount: side === "buy" ? (amount ?? undefined) : undefined,
		p_units: side === "sell" ? (units ?? undefined) : undefined,
	})
	if (!error) return { error: null }
	if (/not enough virtual cash/i.test(error.message)) {
		return { error: t("notEnoughCash") }
	}
	if (/not enough units/i.test(error.message)) {
		return { error: t("notEnoughUnits") }
	}
	if (/nothing to (buy|sell)/i.test(error.message)) {
		return { error: t("nothingToTrade") }
	}
	if (/last day|not running/i.test(error.message)) {
		return { error: t("scenarioOver") }
	}
	return { error: t("orderFailed") }
}

export async function abandonScenario(
	runId: number
): Promise<{ error: string | null }> {
	const t = await getTranslations("scenarios.actions")
	const parsedRun = positiveId.safeParse(runId)
	if (!parsedRun.success) return { error: t("invalidRun") }
	const { error } = await (await db()).rpc("abandon_scenario_run", {
		p_run_id: parsedRun.data,
	})
	if (error) return { error: t("abandonFailed") }
	revalidatePath("/scenarios")
	return { error: null }
}

/**
 * Scores a run that reached its last day and credits earned rewards to the
 * active depot (pending when there is none). Idempotent.
 */
export async function finishScenario(
	runId: number
): Promise<ActionResult<{ finish: ScenarioFinish; result: ScenarioResult }>> {
	const t = await getTranslations("scenarios.actions")
	const parsedRun = positiveId.safeParse(runId)
	if (!parsedRun.success) return fail(t("invalidRun"))
	const depot = await getActiveDepot()
	const client = await db()
	const finish = await client.rpc("finish_scenario_run", {
		p_run_id: parsedRun.data,
		p_depot_id: depot?.id,
	})
	if (finish.error || !finish.data) {
		return fail(t("finishFailed"))
	}
	const result = await client.rpc("get_scenario_result", {
		p_run_id: parsedRun.data,
	})
	if (result.error || !result.data) {
		return fail(t("resultFailed"))
	}
	revalidatePath("/scenarios")
	revalidatePath("/")
	revalidatePath("/transactions")
	return {
		res: {
			finish: finish.data as unknown as ScenarioFinish,
			result: result.data as unknown as ScenarioResult,
		},
		error: null,
	}
}
