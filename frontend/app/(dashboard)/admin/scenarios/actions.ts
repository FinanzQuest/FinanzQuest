"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import { z } from "zod"
import { getServerClient } from "@/lib/auth"
import { hasSpecialRoles } from "@/lib/db"
import { firstZodError, positiveId } from "@/lib/validation"
import type { EventWrite, RuleWrite, ScenarioWrite } from "./_lib/admin_db"

const translationsSchema = z
	.object({ en: z.record(z.string(), z.string()) })
	.optional()

const saveScenarioSchema = z.object({
	id: positiveId.nullable(),
	scenario: z.object({
		title: z.string().trim().min(1),
		summary: z.string(),
		description_md: z.string(),
		asset_id: positiveId,
		start_date: z.string().min(1),
		end_date: z.string().min(1),
		seconds_per_day: z.number().finite().positive(),
		virtual_start_cash: z.number().finite().positive(),
		start_exposure: z.number().finite().min(0).max(1),
		min_return: z.number().finite(),
		min_bonus_score: z.number().finite().min(0).max(1),
		reward_virtual_cash: z.number().finite().min(0),
		bonus_virtual_cash: z.number().finite().min(0),
		translations: translationsSchema,
	}),
	rules: z
		.array(
			z.object({
				id: positiveId.optional(),
				kind: z.enum(["exposure_band", "net_buy", "no_sell"]),
				from_date: z.string().min(1),
				to_date: z.string().min(1),
				min_value: z.number().finite().nullable(),
				max_value: z.number().finite().nullable(),
				weight: z.number().finite().min(0),
				feedback_ok: z.string(),
				feedback_fail: z.string(),
				translations: translationsSchema,
			})
		)
		.max(50),
	events: z
		.array(
			z.object({
				event_date: z.string().min(1),
				title: z.string(),
				body: z.string(),
				source_url: z.string().nullable(),
				kind: z.string(),
				translations: translationsSchema,
			})
		)
		.max(200),
})

type ActionResult<T> = { res: T; error: null } | { res: null; error: string }

type T = Awaited<ReturnType<typeof getTranslations<"scenarios.admin.actions">>>

function fail(message: string): { res: null; error: string } {
	return { res: null, error: message }
}

function mapError(error: { code?: string; message: string }, t: T): string {
	switch (error.code) {
		case "42501":
			return t("noAdmin")
		case "55000":
			return t("published")
		case "22023":
			// publish_scenario explains what is wrong (price rows, rules, state)
			return error.message
		case "23514":
			return t("invalidValues")
		default:
			return t("generic")
	}
}

async function admin() {
	const client = await getServerClient()
	const { hasPermission } = await hasSpecialRoles(["admin"], client)
	return hasPermission === true ? client.schema("depots") : null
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
	const t = await getTranslations("scenarios.admin.actions")
	const parsed = saveScenarioSchema.safeParse(input)
	if (!parsed.success) {
		return fail(await firstZodError(parsed.error, t("invalidSave")))
	}
	const db = await admin()
	if (!db) return fail(t("noAdmin"))

	// one transaction in the DB; after publish it only takes texts, rewards
	// and rule feedback
	const { id, scenario, rules, events } = parsed.data
	const { data, error } = await db.rpc("save_scenario", {
		p_scenario: id === null ? scenario : { id, ...scenario },
		p_rules: rules,
		p_events: events,
	})
	if (error || data === null)
		return fail(error ? mapError(error, t) : t("generic"))

	revalidatePath("/admin/scenarios")
	revalidatePath("/scenarios")
	return { res: { id: data }, error: null }
}

export async function publishScenario(
	id: number
): Promise<ActionResult<{ days: number }>> {
	const t = await getTranslations("scenarios.admin.actions")
	const parsedId = positiveId.safeParse(id)
	if (!parsedId.success) return fail(t("invalidId"))
	const db = await admin()
	if (!db) return fail(t("noAdmin"))
	const { data, error } = await db.rpc("publish_scenario", {
		p_scenario_id: parsedId.data,
	})
	if (error || data === null)
		return fail(error ? mapError(error, t) : t("generic"))
	revalidatePath("/admin/scenarios")
	revalidatePath("/scenarios")
	return { res: { days: data }, error: null }
}

export async function archiveScenario(id: number): Promise<ActionResult<null>> {
	const t = await getTranslations("scenarios.admin.actions")
	const parsedId = positiveId.safeParse(id)
	if (!parsedId.success) return fail(t("invalidId"))
	const db = await admin()
	if (!db) return fail(t("noAdmin"))
	const { error } = await db
		.from("scenarios")
		.update({ status: "archived" })
		.eq("id", parsedId.data)
	if (error) return fail(mapError(error, t))
	revalidatePath("/admin/scenarios")
	revalidatePath("/scenarios")
	return { res: null, error: null }
}

/** Back to draft (admins may always do this). */
export async function unarchiveScenario(
	id: number
): Promise<ActionResult<null>> {
	const t = await getTranslations("scenarios.admin.actions")
	const parsedId = positiveId.safeParse(id)
	if (!parsedId.success) return fail(t("invalidId"))
	const db = await admin()
	if (!db) return fail(t("noAdmin"))
	const { error } = await db
		.from("scenarios")
		.update({ status: "draft" })
		.eq("id", parsedId.data)
	if (error) return fail(mapError(error, t))
	revalidatePath("/admin/scenarios")
	revalidatePath("/scenarios")
	return { res: null, error: null }
}

/** Admins can always delete; runs go with the scenario (DB cascade). */
export async function deleteScenario(id: number): Promise<ActionResult<null>> {
	const t = await getTranslations("scenarios.admin.actions")
	const parsedId = positiveId.safeParse(id)
	if (!parsedId.success) return fail(t("invalidId"))
	const db = await admin()
	if (!db) return fail(t("noAdmin"))
	const { error } = await db.from("scenarios").delete().eq("id", parsedId.data)
	if (error) return fail(mapError(error, t))
	revalidatePath("/admin/scenarios")
	revalidatePath("/scenarios")
	return { res: null, error: null }
}

/** Copies scenario, rules and events into a new draft. */
export async function duplicateScenario(
	id: number
): Promise<ActionResult<{ id: number }>> {
	const t = await getTranslations("scenarios.admin.actions")
	const parsedId = positiveId.safeParse(id)
	if (!parsedId.success) return fail(t("invalidId"))
	const db = await admin()
	if (!db) return fail(t("noAdmin"))
	const [sc, rules, events] = await Promise.all([
		db.from("scenarios").select("*").eq("id", parsedId.data).single(),
		db.from("scenario_rules").select("*").eq("scenario_id", parsedId.data),
		db.from("scenario_events").select("*").eq("scenario_id", parsedId.data),
	])
	if (sc.error || !sc.data) return fail(t("missing"))
	const s = sc.data
	// atomic: scenario, rules and events in one transaction
	const { data: newId, error } = await db.rpc("save_scenario", {
		p_scenario: {
			title: t("copyTitle", { title: s.title }),
			translations: s.translations,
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
		},
		p_rules: (rules.data ?? []).map(r => ({
			kind: r.kind,
			from_date: r.from_date,
			to_date: r.to_date,
			min_value: r.min_value,
			max_value: r.max_value,
			weight: r.weight,
			feedback_ok: r.feedback_ok,
			feedback_fail: r.feedback_fail,
			translations: r.translations,
		})),
		p_events: (events.data ?? []).map(e => ({
			event_date: e.event_date,
			title: e.title,
			body: e.body,
			source_url: e.source_url,
			kind: e.kind,
			translations: e.translations,
		})),
	})
	if (error || newId === null)
		return fail(error ? mapError(error, t) : t("generic"))
	revalidatePath("/admin/scenarios")
	return { res: { id: newId }, error: null }
}
