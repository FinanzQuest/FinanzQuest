"use server"

import { revalidatePath } from "next/cache"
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

const GENERIC = "Das hat nicht geklappt. Versuche es gleich noch einmal."

export async function startScenario(
	scenarioId: number
): Promise<ActionResult<{ runId: number }>> {
	const parsedId = positiveId.safeParse(scenarioId)
	if (!parsedId.success) return fail("Ungültiges Szenario.")
	const { data, error } = await (await db()).rpc("start_scenario_run", {
		p_scenario_id: parsedId.data,
	})
	if (error || data === null) {
		switch (error?.code) {
			case "22023":
				return fail("Dieses Szenario gibt es nicht (mehr).")
			case "42501":
				return fail("Bitte melde Dich an, um ein Szenario zu spielen.")
			case "54000":
				return fail(
					"Du hast heute schon viele Szenarien gestartet. Probiere es morgen wieder."
				)
			default:
				return fail("Das Szenario konnte nicht gestartet werden.")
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
	const parsedRun = positiveId.safeParse(runId)
	const parsedAfter = z.number().int().min(-1).nullable().safeParse(afterIndex)
	if (!parsedRun.success || !parsedAfter.success) {
		return fail("Ungültiger Spielstand.")
	}
	const { data, error } = await (await db()).rpc("get_scenario_state", {
		p_run_id: parsedRun.data,
		p_after_index: parsedAfter.data ?? undefined,
	})
	if (error || !data) return fail("Der Spielstand konnte nicht geladen werden.")
	return { res: data as unknown as ScenarioState, error: null }
}

export async function setScenarioPaused(
	runId: number,
	paused: boolean
): Promise<{ error: string | null }> {
	const parsedRun = positiveId.safeParse(runId)
	const parsedPaused = z.boolean().safeParse(paused)
	if (!parsedRun.success || !parsedPaused.success) return { error: GENERIC }
	const { error } = await (await db()).rpc("set_scenario_paused", {
		p_run_id: parsedRun.data,
		p_paused: parsedPaused.data,
	})
	return { error: error ? GENERIC : null }
}

export async function tradeScenario(input: {
	runId: number
	side: "buy" | "sell"
	/** buy: virtual EUR, null = all cash */
	amount: number | null
	/** sell: units, null = all */
	units: number | null
}): Promise<{ error: string | null }> {
	const parsed = tradeInputSchema.safeParse(input)
	if (!parsed.success) {
		return { error: "Bitte gib eine gültige Menge größer als 0 ein." }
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
		return { error: "Dafür reicht Dein virtuelles Guthaben nicht." }
	}
	if (/not enough units/i.test(error.message)) {
		return { error: "So viele Anteile besitzt Du nicht." }
	}
	if (/nothing to (buy|sell)/i.test(error.message)) {
		return { error: "Bitte gib eine Menge größer als 0 ein." }
	}
	if (/last day|not running/i.test(error.message)) {
		return {
			error: "Das Szenario ist zu Ende, es kann nicht mehr gehandelt werden.",
		}
	}
	return { error: "Die Order konnte nicht ausgeführt werden." }
}

export async function abandonScenario(
	runId: number
): Promise<{ error: string | null }> {
	const parsedRun = positiveId.safeParse(runId)
	if (!parsedRun.success) return { error: "Ungültiger Durchlauf." }
	const { error } = await (await db()).rpc("abandon_scenario_run", {
		p_run_id: parsedRun.data,
	})
	if (error) return { error: "Der Durchlauf konnte nicht beendet werden." }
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
	const parsedRun = positiveId.safeParse(runId)
	if (!parsedRun.success) return fail("Ungültiger Durchlauf.")
	const depot = await getActiveDepot()
	const client = await db()
	const finish = await client.rpc("finish_scenario_run", {
		p_run_id: parsedRun.data,
		p_depot_id: depot?.id,
	})
	if (finish.error || !finish.data) {
		return fail("Das Ergebnis konnte nicht gespeichert werden.")
	}
	const result = await client.rpc("get_scenario_result", {
		p_run_id: parsedRun.data,
	})
	if (result.error || !result.data) {
		return fail("Das Ergebnis konnte nicht geladen werden.")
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
