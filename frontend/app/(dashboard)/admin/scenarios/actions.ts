"use server"

import { revalidatePath } from "next/cache"
import { getServerClient } from "@/lib/auth"
import { hasSpecialRoles } from "@/lib/db"
import {
	type AdminDb,
	adminDb,
	type EventWrite,
	type RuleWrite,
	type ScenarioWrite,
} from "./_lib/admin_db"

type ActionResult<T> = { res: T; error: null } | { res: null; error: string }

const GENERIC = "Das hat nicht geklappt. Versuche es gleich noch einmal."
const NO_ADMIN = "Dafür brauchst Du Admin-Rechte."

function fail(message: string): { res: null; error: string } {
	return { res: null, error: message }
}

function mapError(error: { code?: string; message: string }): string {
	switch (error.code) {
		case "42501":
			return NO_ADMIN
		case "55000":
			return "Veröffentlichte Szenarien lassen sich nur noch in ihren Texten ändern."
		case "22023":
			// publish_scenario explains what is wrong (price rows, rules, state)
			return error.message
		case "23514":
			return "Ungültige Werte: Prüfe Datum, Prozentwerte und Geschwindigkeit."
		default:
			return GENERIC
	}
}

async function admin(): Promise<AdminDb | null> {
	const client = await getServerClient()
	const { hasPermission } = await hasSpecialRoles(["admin"], client)
	return hasPermission === true ? adminDb(client) : null
}

export interface SaveInput {
	/** null: create a new draft */
	id: number | null
	scenario: ScenarioWrite
	/** `id` set for rules that already exist (needed after publish) */
	rules: (RuleWrite & { id?: number })[]
	events: EventWrite[]
}

export async function saveScenario(
	input: SaveInput
): Promise<ActionResult<{ id: number }>> {
	const db = await admin()
	if (!db) return fail(NO_ADMIN)
	if (!input.scenario.title.trim()) return fail("Bitte gib einen Titel an.")

	// one transaction in the DB; after publish it only takes texts, rewards
	// and rule feedback
	const { data, error } = await db.rpc("save_scenario", {
		p_scenario:
			input.id === null ? input.scenario : { id: input.id, ...input.scenario },
		p_rules: input.rules,
		p_events: input.events,
	})
	if (error || data === null) return fail(error ? mapError(error) : GENERIC)

	revalidatePath("/admin/scenarios")
	revalidatePath("/scenarios")
	return { res: { id: data }, error: null }
}

export async function publishScenario(
	id: number
): Promise<ActionResult<{ days: number }>> {
	const db = await admin()
	if (!db) return fail(NO_ADMIN)
	const { data, error } = await db.rpc("publish_scenario", {
		p_scenario_id: id,
	})
	if (error || data === null) return fail(error ? mapError(error) : GENERIC)
	revalidatePath("/admin/scenarios")
	revalidatePath("/scenarios")
	return { res: { days: data }, error: null }
}

export async function archiveScenario(id: number): Promise<ActionResult<null>> {
	const db = await admin()
	if (!db) return fail(NO_ADMIN)
	const { error } = await db
		.from("scenarios")
		.update({ status: "archived" })
		.eq("id", id)
	if (error) return fail(mapError(error))
	revalidatePath("/admin/scenarios")
	revalidatePath("/scenarios")
	return { res: null, error: null }
}

/** Copies scenario, rules and events into a new draft. */
export async function duplicateScenario(
	id: number
): Promise<ActionResult<{ id: number }>> {
	const db = await admin()
	if (!db) return fail(NO_ADMIN)
	const [sc, rules, events] = await Promise.all([
		db.from("scenarios").select("*").eq("id", id).single(),
		db.from("scenario_rules").select("*").eq("scenario_id", id),
		db.from("scenario_events").select("*").eq("scenario_id", id),
	])
	if (sc.error || !sc.data) return fail("Dieses Szenario gibt es nicht (mehr).")
	const s = sc.data
	const created = await db
		.from("scenarios")
		.insert({
			title: `${s.title} (Kopie)`,
			summary: s.summary,
			description_md: s.description_md,
			asset_id: s.asset_id,
			start_date: s.start_date,
			end_date: s.end_date,
			seconds_per_day: s.seconds_per_day,
			virtual_start_cash: s.virtual_start_cash,
			start_exposure: s.start_exposure,
			min_return: s.min_return,
			min_bonus_score: s.min_bonus_score,
			reward_virtual_cash: s.reward_virtual_cash,
			bonus_virtual_cash: s.bonus_virtual_cash,
		})
		.select("id")
		.single()
	if (created.error || !created.data)
		return fail(created.error ? mapError(created.error) : GENERIC)
	const newId = created.data.id
	if (rules.data?.length) {
		const { error } = await db.from("scenario_rules").insert(
			rules.data.map(r => ({
				scenario_id: newId,
				kind: r.kind,
				from_date: r.from_date,
				to_date: r.to_date,
				min_value: r.min_value,
				max_value: r.max_value,
				weight: r.weight,
				feedback_ok: r.feedback_ok,
				feedback_fail: r.feedback_fail,
			}))
		)
		if (error) return fail(mapError(error))
	}
	if (events.data?.length) {
		const { error } = await db.from("scenario_events").insert(
			events.data.map(e => ({
				scenario_id: newId,
				event_date: e.event_date,
				title: e.title,
				body: e.body,
				source_url: e.source_url,
				kind: e.kind,
			}))
		)
		if (error) return fail(mapError(error))
	}
	revalidatePath("/admin/scenarios")
	return { res: { id: newId }, error: null }
}
