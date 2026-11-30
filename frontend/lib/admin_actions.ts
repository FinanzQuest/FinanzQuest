"use server"

// Admin actions. Every export is a public server action endpoint, so each
// one checks the caller's role first — with the caller's own session (the
// RLS-bound server client), never with the service-role client — and only
// then uses the service-role client for the GoTrue admin API.

import type { Client } from "@/database/custom_types"
import { createClient as createAdminClient } from "@/utils/supabase/admin"
import { hasSpecialRoles } from "./db"
import { isLastPlatformAdmin, requireAdmin } from "./require_admin"

type ActionResult = { error?: { message: string } | null }

/**
 * requireAdmin() plus protection of admin accounts: only admins may delete,
 * ban, edit, re-password or change the roles of an admin. Fails closed if the
 * target's roles cannot be read (admins may read all roles via RLS).
 */
async function requireAdminFor(
	targetUserId: string
): Promise<
	{ client: Client; error: null } | { client: null; error: { message: string } }
> {
	const checked = await requireAdmin()
	if (checked.error) return checked
	const { client } = checked

	const [{ data: targetRoles, error: rolesError }, callerIsAdmin] =
		await Promise.all([
			client
				.schema("users")
				.from("special_roles")
				.select("user_role")
				.eq("user_id", targetUserId),
			hasSpecialRoles(["admin"], client),
		])
	if (rolesError || callerIsAdmin.error) {
		return {
			client: null,
			error: { message: "Could not verify the account's roles" },
		}
	}
	const targetIsAdmin = (targetRoles ?? []).some(r => r.user_role === "admin")
	if (targetIsAdmin && !callerIsAdmin.hasPermission) {
		return {
			client: null,
			error: { message: "Admin-Konten können nur von Admins geändert werden" },
		}
	}
	return { client, error: null }
}

/** Plain, serializable error for the client. */
function result(error: { message: string } | null | undefined): ActionResult {
	return error ? { error: { message: error.message } } : {}
}

export async function deleteUser(id: string): Promise<ActionResult> {
	const { client, error } = await requireAdminFor(id)
	if (error) return { error }
	const { data: auth } = await client.auth.getUser()
	if (auth.user?.id === id) {
		return {
			error: { message: "Du kannst dein eigenes Konto hier nicht löschen" },
		}
	}
	if (await isLastPlatformAdmin(id)) {
		return {
			error: {
				message: "Der letzte Plattform-Admin kann nicht gelöscht werden",
			},
		}
	}
	const admin = await createAdminClient()
	return result((await admin.auth.admin.deleteUser(id)).error)
}

export async function banUser(
	id: string,
	ban_duration: string
): Promise<ActionResult> {
	const { error } = await requireAdminFor(id)
	if (error) return { error }
	const admin = await createAdminClient()
	return result(
		(await admin.auth.admin.updateUserById(id, { ban_duration })).error
	)
}

export async function unbanUser(id: string): Promise<ActionResult> {
	return banUser(id, "none")
}

export async function updateUser(
	id: string,
	{
		email,
		user_name,
	}: Partial<{
		email: string | null
		user_name: string | null
	}>
): Promise<ActionResult> {
	if (!email && !user_name) {
		return {}
	}
	if (user_name !== undefined && !user_name?.trim()) {
		return { error: { message: "Der Name darf nicht leer sein" } }
	}
	const { error } = await requireAdminFor(id)
	if (error) return { error }

	const admin = await createAdminClient()
	const { error: updateError } = await admin.auth.admin.updateUserById(id, {
		...(email && { email }),
		user_metadata: {
			...(email && { email }),
			...(user_name && { name: user_name }),
		},
	})
	return result(updateError)
}

export async function changePassword(
	id: string,
	password: string
): Promise<ActionResult> {
	const { error } = await requireAdminFor(id)
	if (error) return { error }
	const admin = await createAdminClient()
	return result((await admin.auth.admin.updateUserById(id, { password })).error)
}

export async function newUser({
	email,
	password,
	user_name,
}: {
	email: string
	password: string
	user_name: string
}): Promise<ActionResult> {
	const { error } = await requireAdmin()
	if (error) return { error }
	const admin = await createAdminClient()
	const { error: createError } = await admin.auth.admin.createUser({
		email,
		password,
		user_metadata: { name: user_name },
	})
	return result(createError)
}

// The rest goes through checked database functions with the caller's own
// session; the role check here only gives a clear error early.

export async function changeBudget(
	depot_id: number,
	budget: number
): Promise<ActionResult> {
	const { client, error } = await requireAdmin()
	if (error) return { error }
	return result(
		(
			await client
				.schema("depots")
				.rpc("change_budget", { p_depot_id: depot_id, p_budget: budget })
		).error
	)
}

export async function deleteDepot(depot_id: number): Promise<ActionResult> {
	const { client, error } = await requireAdmin()
	if (error) return { error }
	return result(
		(await client.schema("depots").from("depots").delete().eq("id", depot_id))
			.error
	)
}

export async function grantReward(
	depot_id: number,
	amount: number
): Promise<ActionResult> {
	const { client, error } = await requireAdmin()
	if (error) return { error }
	return result(
		(
			await client
				.schema("depots")
				.rpc("grant_reward", { p_depot_id: depot_id, p_amount: amount })
		).error
	)
}

/**
 * Grants or revokes the admin role through the checked `grant_role` /
 * `revoke_role` functions with the caller's own session. The database
 * guards (own role, last admin) surface as the returned error message.
 */
export async function setAdminRole(
	user_id: string,
	admin: boolean
): Promise<ActionResult> {
	const { client, error } = await requireAdmin()
	if (error) return { error }
	const args = { p_user_id: user_id, p_user_role: "admin" as const }
	const users = client.schema("users")
	return result(
		(admin
			? await users.rpc("grant_role", args)
			: await users.rpc("revoke_role", args)
		).error
	)
}

/**
 * Renames a depot through `rename_depot` with the caller's own session; the
 * database checks membership / management rights and the 1-40 char limit.
 */
export async function renameDepot(
	depot_id: number,
	name: string
): Promise<ActionResult> {
	const { client, error } = await requireAdmin()
	if (error) return { error }
	return result(
		(
			await client
				.schema("depots")
				.rpc("rename_depot", { p_depot_id: depot_id, p_name: name })
		).error
	)
}
