"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { getServerClient, getUser } from "@/lib/auth"
import { clearActiveDepotId } from "@/lib/depot_cookie/server"

/** Leaves the current space; depots move back to the public space. */
export async function leaveSpace(): Promise<{ error?: { message: string } }> {
	const { user } = await getUser()
	if (!user) return { error: { message: "Nicht angemeldet." } }
	const client = await getServerClient()
	const { error } = await (
		client.schema("users") as unknown as {
			rpc(fn: "leave_space"): PromiseLike<{ error: { message: string } | null }>
		}
	).rpc("leave_space")
	if (error) {
		return {
			error: {
				message: "Austreten fehlgeschlagen. Bitte versuche es später erneut.",
			},
		}
	}
	await clearActiveDepotId()
	revalidatePath("/", "layout")
	redirect("/")
}
