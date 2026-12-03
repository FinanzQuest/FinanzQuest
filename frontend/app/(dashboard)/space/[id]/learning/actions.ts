"use server"

import { getTranslations } from "next-intl/server"
import { getServerClient } from "@/lib/auth"
import { positiveId, uuidString } from "@/lib/validation"
import type { ClassLessonRow } from "./types"

/** Per-lesson progress of one student; the DB function enforces space admin / platform admin. */
export async function getStudentLessons(
	spaceId: number,
	userId: string
): Promise<{ rows: ClassLessonRow[]; error: string | null }> {
	const t = await getTranslations("tutorial.learning")
	const parsedSpace = positiveId.safeParse(spaceId)
	const parsedUser = uuidString.safeParse(userId)
	if (!parsedSpace.success || !parsedUser.success) {
		return { rows: [], error: t("invalidInput") }
	}
	const users = (await getServerClient()).schema("users")
	const { data, error } = await users.rpc("tutorial_class_lessons", {
		p_space_id: parsedSpace.data,
		p_user_id: parsedUser.data,
	})
	if (error || !data) {
		return {
			rows: [],
			error:
				error?.code === "42501" ? t("noPermission") : t("loadFailed"),
		}
	}
	return { rows: data, error: null }
}
