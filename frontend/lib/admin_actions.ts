"use server"

// Admin actions. Every export is a public server action endpoint, so each
// one checks the caller's role first — with the caller's own session (the
// RLS-bound server client), never with the service-role client — and only
// then uses the service-role client for the GoTrue admin API.

import { getTranslations } from "next-intl/server"
import { z } from "zod"
import type { Client } from "@/database/custom_types"
import { createClient as createAdminClient } from "@/utils/supabase/admin"
import { hasSpecialRoles } from "./db"
import { isLastPlatformAdmin, requireAdmin } from "./require_admin"
import {
	emailString,
	firstZodError,
	passwordString,
	positiveId,
	trimmedText,
	uuidString,
} from "./validation"

const banDurationSchema = z.string().regex(/^(none|\d+[smh])$/)
const updateUserSchema = z.object({
	email: emailString.nullable().optional(),
	user_name: z.string().nullable().optional(),
})
const newUserSchema = z.object({
	email: emailString,
	password: passwordString,
	user_name: trimmedText(100),
})
const depotNameSchema = trimmedText(40)
const budgetSchema = z.number().int().min(0).max(1_000_000_000)
const rewardAmountSchema = z
	.number()
	.int()
	.refine(n => n !== 0)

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
		const t = await getTranslations("admin")
		return {
			client: null,
			error: { message: t("actions.rolesUnverified") },
		}
	}
	const targetIsAdmin = (targetRoles ?? []).some(r => r.user_role === "admin")
	if (targetIsAdmin && !callerIsAdmin.hasPermission) {
		const t = await getTranslations("admin")
		return {
			client: null,
			error: { message: t("actions.adminOnly") },
		}
	}
	return { client, error: null }
}

/** Plain, serializable error for the client. */
function result(error: { message: string } | null | undefined): ActionResult {
	return error ? { error: { message: error.message } } : {}
}

export async function deleteUser(id: string): Promise<ActionResult> {
	const t = await getTranslations("admin")
	const parsedId = uuidString.safeParse(id)
	if (!parsedId.success) {
		return { error: { message: t("actions.invalidUserId") } }
	}
	const { client, error } = await requireAdminFor(parsedId.data)
	if (error) return { error }
	const { data: auth } = await client.auth.getUser()
	if (auth.user?.id === parsedId.data) {
		return {
			error: { message: t("actions.cannotDeleteSelf") },
		}
	}
	if (await isLastPlatformAdmin(parsedId.data)) {
		return {
			error: { message: t("actions.cannotDeleteLastAdmin") },
		}
	}
	const admin = await createAdminClient()
	return result((await admin.auth.admin.deleteUser(parsedId.data)).error)
}

export async function banUser(
	id: string,
	ban_duration: string
): Promise<ActionResult> {
	const parsedId = uuidString.safeParse(id)
	const parsedDuration = banDurationSchema.safeParse(ban_duration)
	if (!parsedId.success || !parsedDuration.success) {
		const t = await getTranslations("admin")
		return { error: { message: t("actions.invalidInput") } }
	}
	const { error } = await requireAdminFor(parsedId.data)
	if (error) return { error }
	const admin = await createAdminClient()
	return result(
		(
			await admin.auth.admin.updateUserById(parsedId.data, {
				ban_duration: parsedDuration.data,
			})
		).error
	)
}

export async function unbanUser(id: string): Promise<ActionResult> {
	return banUser(id, "none")
}

export async function updateUser(
	id: string,
	payload: Partial<{
		email: string | null
		user_name: string | null
	}>
): Promise<ActionResult> {
	const parsedId = uuidString.safeParse(id)
	const parsed = updateUserSchema.safeParse(payload)
	const t = await getTranslations("admin")
	if (!parsedId.success || !parsed.success) {
		return { error: { message: t("actions.invalidInput") } }
	}
	const { email, user_name } = parsed.data
	if (!email && !user_name) {
		return {}
	}
	if (user_name !== undefined && !user_name?.trim()) {
		return { error: { message: t("actions.nameEmpty") } }
	}
	const { error } = await requireAdminFor(parsedId.data)
	if (error) return { error }

	const cleanName = user_name?.trim()
	const admin = await createAdminClient()
	const { error: updateError } = await admin.auth.admin.updateUserById(
		parsedId.data,
		{
			...(email && { email }),
			user_metadata: {
				...(email && { email }),
				...(cleanName && { name: cleanName }),
			},
		}
	)
	return result(updateError)
}

export async function changePassword(
	id: string,
	password: string
): Promise<ActionResult> {
	const parsedId = uuidString.safeParse(id)
	const parsedPassword = passwordString.safeParse(password)
	const t = await getTranslations("admin")
	if (!parsedId.success) {
		return { error: { message: t("actions.invalidUserId") } }
	}
	if (!parsedPassword.success) {
		return {
			error: {
				message: await firstZodError(
					parsedPassword.error,
					t("actions.invalidPassword")
				),
			},
		}
	}
	const { error } = await requireAdminFor(parsedId.data)
	if (error) return { error }
	const admin = await createAdminClient()
	return result(
		(
			await admin.auth.admin.updateUserById(parsedId.data, {
				password: parsedPassword.data,
			})
		).error
	)
}

export async function newUser(input: {
	email: string
	password: string
	user_name: string
}): Promise<ActionResult> {
	const parsed = newUserSchema.safeParse(input)
	if (!parsed.success) {
		return {
			error: {
				message: await firstZodError(
					parsed.error,
					(await getTranslations("admin"))("actions.invalidInput")
				),
			},
		}
	}
	const { error } = await requireAdmin()
	if (error) return { error }
	const admin = await createAdminClient()
	const { error: createError } = await admin.auth.admin.createUser({
		email: parsed.data.email,
		password: parsed.data.password,
		user_metadata: { name: parsed.data.user_name },
	})
	return result(createError)
}

// The rest goes through checked database functions with the caller's own
// session; the role check here only gives a clear error early.

export async function changeBudget(
	depot_id: number,
	budget: number
): Promise<ActionResult> {
	const parsedDepot = positiveId.safeParse(depot_id)
	const parsedBudget = budgetSchema.safeParse(budget)
	if (!parsedDepot.success || !parsedBudget.success) {
		const t = await getTranslations("admin")
		return { error: { message: t("actions.invalidBudgetOrDepot") } }
	}
	const { client, error } = await requireAdmin()
	if (error) return { error }
	return result(
		(
			await client.schema("depots").rpc("change_budget", {
				p_depot_id: parsedDepot.data,
				p_budget: parsedBudget.data,
			})
		).error
	)
}

export async function deleteDepot(depot_id: number): Promise<ActionResult> {
	const parsedDepot = positiveId.safeParse(depot_id)
	if (!parsedDepot.success) {
		const t = await getTranslations("admin")
		return { error: { message: t("actions.invalidDepot") } }
	}
	const { client, error } = await requireAdmin()
	if (error) return { error }
	return result(
		(
			await client
				.schema("depots")
				.from("depots")
				.delete()
				.eq("id", parsedDepot.data)
		).error
	)
}

export async function grantReward(
	depot_id: number,
	amount: number
): Promise<ActionResult> {
	const parsedDepot = positiveId.safeParse(depot_id)
	const parsedAmount = rewardAmountSchema.safeParse(amount)
	if (!parsedDepot.success || !parsedAmount.success) {
		const t = await getTranslations("admin")
		return { error: { message: t("actions.invalidAmountOrDepot") } }
	}
	const { client, error } = await requireAdmin()
	if (error) return { error }
	return result(
		(
			await client.schema("depots").rpc("grant_reward", {
				p_depot_id: parsedDepot.data,
				p_amount: parsedAmount.data,
			})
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
	const parsedId = uuidString.safeParse(user_id)
	const parsedAdmin = z.boolean().safeParse(admin)
	if (!parsedId.success || !parsedAdmin.success) {
		const t = await getTranslations("admin")
		return { error: { message: t("actions.invalidInput") } }
	}
	const { client, error } = await requireAdmin()
	if (error) return { error }
	const args = { p_user_id: parsedId.data, p_user_role: "admin" as const }
	const users = client.schema("users")
	return result(
		(parsedAdmin.data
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
	const parsedDepot = positiveId.safeParse(depot_id)
	const parsedName = depotNameSchema.safeParse(name)
	if (!parsedDepot.success || !parsedName.success) {
		const t = await getTranslations("admin")
		return { error: { message: t("actions.invalidDepotName") } }
	}
	const { client, error } = await requireAdmin()
	if (error) return { error }
	return result(
		(
			await client.schema("depots").rpc("rename_depot", {
				p_depot_id: parsedDepot.data,
				p_name: parsedName.data,
			})
		).error
	)
}
