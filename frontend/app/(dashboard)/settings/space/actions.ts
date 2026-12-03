"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { getTranslations } from "next-intl/server"
import { getServerClient, getUser } from "@/lib/auth"
import { clearActiveDepotId } from "@/lib/depot_cookie/server"

/** Leaves the current space; depots move back to the public space. */
export async function leaveSpace(): Promise<{ error?: { message: string } }> {
	const t = await getTranslations("settings.space")
	const { user } = await getUser()
	if (!user) return { error: { message: t("notSignedIn") } }
	const client = await getServerClient()
	const { error } = await client.schema("users").rpc("leave_space")
	if (error) {
		return {
			error: { message: t("leaveError") },
		}
	}
	await clearActiveDepotId()
	revalidatePath("/", "layout")
	redirect("/")
}
