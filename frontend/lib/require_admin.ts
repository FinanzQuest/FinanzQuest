// Shared platform-admin gate for server actions. Deliberately NOT in a
// "use server" file: an exported async function there becomes a public
// endpoint. The role is checked with the caller's own session (RLS-bound
// server client), never with the service-role client.

import { getTranslations } from "next-intl/server"
import type { Client } from "@/database/custom_types"
import { createClient as createAdminClient } from "@/utils/supabase/admin"
import { createClient } from "@/utils/supabase/server"
import { hasSpecialRoles } from "./db"

/** The caller's server client if they are a platform admin, else an error. */
export async function requireAdmin(): Promise<
	{ client: Client; error: null } | { client: null; error: { message: string } }
> {
	const client = await createClient()
	const { error, hasPermission } = await hasSpecialRoles(["admin"], client)
	if (error || !hasPermission) {
		const t = await getTranslations("admin")
		return {
			client: null,
			error: { message: error?.message ?? t("actions.permissionUnverified") },
		}
	}
	return { client, error: null }
}

/**
 * True if `userId` is a platform admin and the only one. GoTrue's admin API
 * carries no JWT, so the DB admin guard does not see account deletions; the
 * callers check this instead. Fails closed (true) if the count is unreadable.
 */
export async function isLastPlatformAdmin(userId: string): Promise<boolean> {
	const admin = await createAdminClient()
	const { data, error } = await admin
		.schema("users")
		.from("special_roles")
		.select("user_id")
		.eq("user_role", "admin")
	if (error) return true
	const ids = (data ?? []).map(r => r.user_id)
	return ids.includes(userId) && ids.length <= 1
}
