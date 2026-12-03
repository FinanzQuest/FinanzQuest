"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { getServerClient, getUser } from "@/lib/auth"
import { clearActiveDepotId } from "@/lib/depot_cookie/server"
import { trimmedText } from "@/lib/validation"

type ActionResult = { error?: { message: string } }
const inviteCodeSchema = trimmedText(128)

/** Joins the space of an invite code; the DB function enforces all rules. */
export async function joinSpace(code: string): Promise<ActionResult> {
	const parsed = inviteCodeSchema.safeParse(code)
	if (!parsed.success) {
		return { error: { message: "Dieser Einladungslink ist ungültig." } }
	}
	const { user } = await getUser()
	if (!user) return { error: { message: "Nicht angemeldet." } }
	const client = await getServerClient()
	const { error } = await client
		.schema("users")
		.rpc("join_space", { p_code: parsed.data })
	if (error) {
		let message = "Beitritt fehlgeschlagen. Bitte versuche es später erneut."
		if (error.code === "P0002") {
			message = "Dieser Einladungslink ist ungültig oder nicht mehr aktiv."
		} else if (error.code === "42501") {
			// the DB messages are already German and user-facing
			message = error.message
		}
		return { error: { message } }
	}
	// depots moved: the active depot cookie may point to an old space
	await clearActiveDepotId()
	revalidatePath("/", "layout")
	redirect("/")
}
