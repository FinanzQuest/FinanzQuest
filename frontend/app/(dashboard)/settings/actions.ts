"use server"

// Every export of a "use server" file is a public endpoint: only the actions
// the settings UI calls are exported; helpers stay module-private. All of
// them act on the caller's own session; ids of the user come from getUser(),
// never from the client.

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { getTranslations } from "next-intl/server"
import { z } from "zod"
import {
	email as emailSchema,
	name as nameSchema,
	password as passwordSchema,
} from "@/app/(auth)/signup/form_schema"
import { isLocale, LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS } from "@/i18n/locales"
import { getUser } from "@/lib/auth"
import { clearActiveDepotId, getActiveDepotId } from "@/lib/depot_cookie/server"
import { isLastPlatformAdmin } from "@/lib/require_admin"
import { positiveId } from "@/lib/validation"
import { createClient as createAdminClient } from "@/utils/supabase/admin"
import { createClient } from "@/utils/supabase/server"

type ActionResult = { error?: { message: string } }

const fail = (message: string): ActionResult => ({ error: { message } })

const depotName = z.string().trim().min(1).max(100)

/** The verified caller, or an error result. */
async function requireUser() {
	const { user } = await getUser()
	if (!user) {
		const t = await getTranslations("settings.actions")
		return { user: null, error: t("notSignedIn") } as const
	}
	return { user, error: null } as const
}

function refresh() {
	revalidatePath("/", "layout")
}

/** Re-checks the current password with the caller's own e-mail. */
async function verifyPassword(email: string | undefined, password: string) {
	if (!email || !password) return false
	const client = await createClient()
	const { error } = await client.auth.signInWithPassword({ email, password })
	return !error
}

export async function updateName(name: string): Promise<ActionResult> {
	const t = await getTranslations("settings.actions")
	const parsed = nameSchema.safeParse(name)
	if (!parsed.success) return fail(t("invalidName"))
	const { error } = await requireUser()
	if (error !== null) return fail(error)
	const client = await createClient()
	const res = await client.auth.updateUser({ data: { name: parsed.data } })
	if (res.error) return fail(res.error.message)
	refresh()
	return {}
}

/** Stores the UI language in user_metadata.locale and the NEXT_LOCALE cookie. */
export async function updateLocale(locale: string): Promise<ActionResult> {
	const t = await getTranslations("common")
	if (!isLocale(locale)) return fail(t("errors.generic"))
	const { error } = await requireUser()
	if (error !== null) return fail(error)
	const client = await createClient()
	const res = await client.auth.updateUser({ data: { locale } })
	if (res.error) return fail(res.error.message)
	// new access token with the new user_metadata: the proxy syncs the cookie
	// from the token and would otherwise reset it to the old locale
	const refreshed = await client.auth.refreshSession()
	if (refreshed.error) return fail(refreshed.error.message)
	;(await cookies()).set(LOCALE_COOKIE, locale, LOCALE_COOKIE_OPTIONS)
	refresh()
	return {}
}

export async function updateEmail(email: string): Promise<ActionResult> {
	const t = await getTranslations("settings.actions")
	const parsed = emailSchema.safeParse(email)
	if (!parsed.success) return fail(t("invalidEmail"))
	const { user, error } = await requireUser()
	if (error !== null) return fail(error)
	if (user.is_anonymous) return fail(t("guestNeedsAccount"))
	if (parsed.data === user.email) {
		return fail(t("sameEmail"))
	}
	const client = await createClient()
	const res = await client.auth.updateUser({ email: parsed.data })
	if (res.error) {
		return fail(
			res.error.code === "email_exists"
				? t("emailExists")
				: res.error.message
		)
	}
	refresh()
	return {}
}

export async function updatePassword(
	current: string,
	next: string
): Promise<ActionResult> {
	const t = await getTranslations("settings.actions")
	const parsed = passwordSchema.safeParse(next)
	if (!parsed.success) return fail(t("passwordTooShort"))
	const { user, error } = await requireUser()
	if (error !== null) return fail(error)
	if (user.is_anonymous) return fail(t("guestNeedsAccount"))
	if (!(await verifyPassword(user.email, current))) {
		return fail(t("currentPasswordWrong"))
	}
	const client = await createClient()
	const res = await client.auth.updateUser({ password: parsed.data })
	if (res.error) return fail(res.error.message)
	return {}
}

export async function renameDepot(
	depotId: number,
	name: string
): Promise<ActionResult> {
	const t = await getTranslations("settings.actions")
	const parsed = depotName.safeParse(name)
	if (!parsed.success) return fail(t("depotNameInvalid"))
	const { error } = await requireUser()
	if (error !== null) return fail(error)
	const client = await createClient()
	const res = await client
		.schema("depots")
		.rpc("rename_depot", { p_depot_id: depotId, p_name: parsed.data })
	if (res.error) return fail(res.error.message)
	refresh()
	return {}
}

/** Deletes a solo depot or leaves a shared one; redirects if none remain. */
export async function deleteDepot(depotId: number): Promise<ActionResult> {
	const t = await getTranslations("settings.actions")
	const parsedDepot = positiveId.safeParse(depotId)
	if (!parsedDepot.success) return fail(t("invalidDepot"))
	const { user, error } = await requireUser()
	if (error !== null) return fail(error)
	const activeId = await getActiveDepotId(user.id)
	const client = await createClient()
	const res = await client
		.schema("depots")
		.rpc("delete_own_depot", { p_depot_id: parsedDepot.data })
	if (res.error) return fail(res.error.message)

	if (activeId === parsedDepot.data) await clearActiveDepotId()

	// fresh query: the per-request cache of getUserDepots() is stale here
	const remaining = await client
		.schema("depots")
		.from("depots")
		.select("id")
		.contains("users", [user.id])
		.limit(1)
	refresh()
	if (!remaining.error && remaining.data.length === 0) {
		redirect("/new_depot")
	}
	return {}
}

/** Creates a depot without switching to it. */
export async function createDepot(name: string): Promise<ActionResult> {
	const t = await getTranslations("settings.actions")
	const parsed = depotName.or(z.literal("")).safeParse(name)
	if (!parsed.success) return fail(t("depotNameTooLong"))
	const { user, error } = await requireUser()
	if (error !== null) return fail(error)
	if (user.is_anonymous) return fail(t("guestOneDepot"))
	const client = await createClient()
	const res = await client.schema("depots").rpc("new_depot_for_user", {
		p_user_id: user.id,
		// empty -> random friendly name (database default)
		p_name: parsed.data || undefined,
	})
	if (res.error) return fail(res.error.message)
	refresh()
	return {}
}

/**
 * Deletes the caller's own account. Regular users confirm with their current
 * password, guests with the typed word. The depot cleanup runs in the DB.
 */
export async function deleteAccount(
	confirmation: string
): Promise<ActionResult> {
	const t = await getTranslations("settings.actions")
	const tAccount = await getTranslations("settings.account")
	const parsedConfirmation = z.string().max(200).safeParse(confirmation)
	if (!parsedConfirmation.success) return fail(t("invalidConfirmation"))
	const { user, error } = await requireUser()
	if (error !== null) return fail(error)

	if (user.is_anonymous) {
		const word = tAccount("confirmWord")
		if (parsedConfirmation.data.trim() !== word)
			return fail(t("typeWord", { word }))
	} else if (!(await verifyPassword(user.email, parsedConfirmation.data))) {
		return fail(t("passwordWrong"))
	}

	if (await isLastPlatformAdmin(user.id)) {
		return fail(t("lastAdmin"))
	}

	const admin = await createAdminClient()
	const res = await admin.auth.admin.deleteUser(user.id)
	if (res.error) return fail(res.error.message)

	await clearActiveDepotId()
	const client = await createClient()
	await client.auth.signOut()
	refresh()
	redirect("/login")
}
