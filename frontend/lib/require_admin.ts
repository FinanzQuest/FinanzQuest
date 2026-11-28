// Shared platform-admin gate for server actions. Deliberately NOT in a
// "use server" file: an exported async function there becomes a public
// endpoint. The role is checked with the caller's own session (RLS-bound
// server client), never with the service-role client.

import type { Client } from "@/database/custom_types"
import { createClient } from "@/utils/supabase/server"
import { hasSpecialRoles } from "./db"

/** The caller's server client if they are a platform admin, else an error. */
export async function requireAdmin(): Promise<
	{ client: Client; error: null } | { client: null; error: { message: string } }
> {
	const client = await createClient()
	const { error, hasPermission } = await hasSpecialRoles(["admin"], client)
	if (error || !hasPermission) {
		return {
			client: null,
			error: { message: error?.message ?? "Could not verify permissions" },
		}
	}
	return { client, error: null }
}
