"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import { z } from "zod"
import { getServerClient } from "@/lib/auth"
import { positiveId } from "@/lib/validation"
import { getLessonMeta } from "./catalog"
import type { CompleteResult } from "./types"

const lessonIdSchema = z.string().trim().min(1).max(120)
const completeLessonSchema = z.object({
	lessonId: lessonIdSchema,
	attemptId: positiveId,
	score: z.number().min(0).max(1),
	depotId: positiveId.nullable(),
})

export interface CompleteLessonInput {
	lessonId: string
	attemptId: number
	/** share of exercises answered correctly on the first try, 0..1 */
	score: number
	/** depot to credit the virtual reward to; null when none is selected */
	depotId: number | null
}

async function db() {
	return (await getServerClient()).schema("users")
}

export type StartLessonResult =
	| { attemptId: number; error: null; locked: false }
	| { attemptId: null; error: string; locked: boolean }

/** Opens an attempt for the player (rate-limited and unlock-checked by the DB). */
export async function startLesson(
	lessonId: string
): Promise<StartLessonResult> {
	const t = await getTranslations("tutorial.actions")
	const parsedId = lessonIdSchema.safeParse(lessonId)
	if (!parsedId.success || !getLessonMeta(parsedId.data)) {
		return { attemptId: null, error: t("unknownLesson"), locked: false }
	}
	const { data, error } = await (await db()).rpc("start_lesson", {
		p_lesson_id: parsedId.data,
	})
	if (error || data === null) {
		switch (error?.code) {
			case "42501":
				return { attemptId: null, error: t("locked"), locked: true }
			case "54000":
				return {
					attemptId: null,
					error: t("rateLimited"),
					locked: false,
				}
			default:
				return {
					attemptId: null,
					error: t("startFailed"),
					locked: false,
				}
		}
	}
	return { attemptId: Number(data), error: null, locked: false }
}

export async function completeLesson(
	input: CompleteLessonInput
): Promise<{ res: CompleteResult | null; error: string | null }> {
	const t = await getTranslations("tutorial.actions")
	const parsed = completeLessonSchema.safeParse(input)
	if (!parsed.success || !getLessonMeta(parsed.data.lessonId)) {
		return { res: null, error: t("invalidInput") }
	}
	const { lessonId, attemptId, score, depotId } = parsed.data
	const { data, error } = await (await db()).rpc("complete_lesson", {
		p_lesson_id: lessonId,
		p_attempt_id: attemptId,
		p_score: score,
		p_depot_id: depotId ?? undefined,
	})
	const row = data?.[0]
	if (error || !row) {
		if (error?.code === "22023" && /too fast/i.test(error.message)) {
			return {
				res: null,
				error: t("tooFast"),
			}
		}
		if (error?.code === "42501") {
			return { res: null, error: t("noPermission") }
		}
		return {
			res: null,
			error: t("saveFailed"),
		}
	}
	revalidatePath("/tutorial", "layout")
	revalidatePath("/")
	revalidatePath("/transactions")
	return {
		res: {
			passed: row.passed,
			firstCompletion: row.first_completion,
			xpAwarded: row.xp_awarded,
			virtualCashAwarded: Number(row.virtual_cash_awarded),
			rewardPending: row.passed && depotId === null && row.first_completion,
			mastery: row.mastery,
			streak: row.streak,
			xpTotal: row.xp_total,
		},
		error: null,
	}
}
