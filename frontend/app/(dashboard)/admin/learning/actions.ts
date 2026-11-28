"use server"

import { getServerClient } from "@/lib/auth"
import {
	type ClassLessonRow,
	usersClient,
} from "../../tutorial/_engine/db_types"

/** Per-lesson progress of one student; the DB function enforces space admin / platform admin. */
export async function getStudentLessons(
	userId: string
): Promise<{ rows: ClassLessonRow[]; error: string | null }> {
	const users = usersClient(await getServerClient())
	const space = await users.rpc("my_space")
	const spaceId = space.data?.[0]?.id
	if (space.error || spaceId === undefined) {
		return { rows: [], error: "Fortschritt konnte nicht geladen werden." }
	}
	const { data, error } = await users.rpc("tutorial_class_lessons", {
		p_space_id: spaceId,
		p_user_id: userId,
	})
	if (error || !data) {
		return {
			rows: [],
			error:
				error?.code === "42501"
					? "Keine Berechtigung."
					: "Fortschritt konnte nicht geladen werden.",
		}
	}
	return { rows: data, error: null }
}
