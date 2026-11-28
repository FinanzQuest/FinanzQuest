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

/** Texts and rewards: what the DB guard still allows after publish. */
function textsOnly(s: ScenarioWrite): Partial<ScenarioWrite> {
	return {
		title: s.title,
		summary: s.summary,
		description_md: s.description_md,
		reward_virtual_cash: s.reward_virtual_cash,
		bonus_virtual_cash: s.bonus_virtual_cash,
	}
}

export async function saveScenario(
	input: SaveInput
): Promise<ActionResult<{ id: number }>> {
	const db = await admin()
	if (!db) return fail(NO_ADMIN)
	if (!input.scenario.title.trim()) return fail("Bitte gib einen Titel an.")

	let id = input.id
	let isDraft = true
	if (id === null) {
		const { data, error } = await db
			.from("scenarios")
			.insert(input.scenario)
			.select("id")
			.single()
		if (error || !data) return fail(error ? mapError(error) : GENERIC)
		id = data.id
	} else {
		const { data: cur, error: curErr } = await db
			.from("scenarios")
			.select("status")
			.eq("id", id)
			.single()
		if (curErr || !cur) return fail("Dieses Szenario gibt es nicht (mehr).")
		isDraft = cur.status === "draft"
		const { error } = await db
			.from("scenarios")
			.update(isDraft ? input.scenario : textsOnly(input.scenario))
			.eq("id", id)
		if (error) return fail(mapError(error))
	}

	// rules: a draft's rules are replaced; afterwards only feedback texts change
	if (isDraft) {
		const del = await db.from("scenario_rules").delete().eq("scenario_id", id)
		if (del.error) return fail(mapError(del.error))
		if (input.rules.length > 0) {
			const ins = await db.from("scenario_rules").insert(
				input.rules.map(r => ({
					scenario_id: id,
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
			if (ins.error) return fail(mapError(ins.error))
		}
	} else {
		for (const r of input.rules) {
			if (r.id === undefined) continue
			const { error } = await db
				.from("scenario_rules")
				.update({ feedback_ok: r.feedback_ok, feedback_fail: r.feedback_fail })
				.eq("id", r.id)
			if (error) return fail(mapError(error))
		}
	}

	// events are plain content: always replaced
	const delEv = await db.from("scenario_events").delete().eq("scenario_id", id)
	if (delEv.error) return fail(mapError(delEv.error))
	if (input.events.length > 0) {
		const ins = await db.from("scenario_events").insert(
			input.events.map(e => ({
				scenario_id: id,
				event_date: e.event_date,
				title: e.title,
				body: e.body,
				source_url: e.source_url || null,
			}))
		)
		if (ins.error) return fail(mapError(ins.error))
	}

	revalidatePath("/admin/scenarios")
	revalidatePath("/scenarios")
	return { res: { id }, error: null }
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
