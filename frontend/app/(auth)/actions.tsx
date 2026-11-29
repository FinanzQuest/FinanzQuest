"use server"

// Every export of a "use server" file is a public endpoint: only the actions
// the forms call are exported; helpers stay module-private.

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { clearActiveDepotId, setActiveDepotId } from "@/lib/depot_cookie/server"
import { safeNext } from "@/lib/safe_next"
import { createClient } from "@/utils/supabase/server"

export async function loginRedirect(
	email: string,
	password: string,
	next?: string
) {
	const client = await createClient()
	const { error } = await client.auth.signInWithPassword({
		email,
		password,
	})

	if (error) {
		return {
			message:
				error.code === "email_not_confirmed"
					? "Deine E-Mail-Adresse ist noch nicht bestätigt. Prüfe dein Postfach (auch den Spam-Ordner) oder lass dir den Link erneut senden."
					: error.message,
			unconfirmed: error.code === "email_not_confirmed",
		}
	}

	// a previous user's depot cookie does not apply; the first depot is active
	await clearActiveDepotId()

	revalidatePath("/", "layout")
	redirect(safeNext(next))
}

type ServerClient = Awaited<ReturnType<typeof createClient>>

/** Creates a depot and makes it the active one; else a message. */
async function createAndActivateDepot(
	client: ServerClient,
	userId: string,
	name?: string
): Promise<{ message?: string }> {
	const res = await client.schema("depots").rpc("new_depot_for_user", {
		p_user_id: userId,
		// empty -> random friendly name (database default)
		p_name: name?.trim() || undefined,
	})

	if (res.error) {
		return { message: res.error.message }
	}
	if (!res.data) {
		return { message: "Depot not found" }
	}

	await setActiveDepotId(res.data, userId)
	revalidatePath("/", "layout")
	return {}
}

/**
 * The first depot (/new_depot). No server redirect: the client router still
 * caches "/" as the redirect to /new_depot it got while there was no depot,
 * and neither revalidatePath nor refresh() clears that entry, so a redirect
 * here lands on /new_depot again. The form navigates with a full page load.
 */
export async function createFirstDepot(
	name?: string
): Promise<{ message?: string }> {
	const client = await createClient()
	const { data, error } = await client.auth.getUser()

	if (error || !data.user) {
		return { message: error?.message ?? "Could not fetch user" }
	}

	// atomic in the DB: a stale tab, retry or second click gets the existing
	// first depot back instead of opening another
	const res = await client.schema("depots").rpc("create_first_depot", {
		// empty -> random friendly name (database default)
		p_name: name?.trim() || undefined,
	})
	if (res.error) return { message: res.error.message }
	if (!res.data) return { message: "Depot not found" }

	await setActiveDepotId(res.data, data.user.id)
	revalidatePath("/", "layout")
	return {}
}

export async function signUpRedirect(
	fullName: string,
	email: string,
	password: string,
	next?: string
) {
	const client = await createClient()
	const target = safeNext(next, "")
	const origin = (await headers()).get("origin")
	const { data, error } = await client.auth.signUp({
		email,
		password,
		options: {
			data: { name: fullName },
			// the mail template falls back to its own next when this is absent
			emailRedirectTo:
				target && origin
					? `${origin}/confirm?next=${encodeURIComponent(target)}`
					: undefined,
		},
	})

	if (error) {
		return { message: error.message }
	}

	// e-mail verification on: no session until the link in the mail is opened
	if (!data.session) {
		return { pendingEmail: email, kind: "signup" as const }
	}

	await clearActiveDepotId()
	revalidatePath("/", "layout")
	redirect(safeNext(next))
}

/** Sends the confirmation mail again (sign-up, or guest upgrade). */
export async function resendConfirmation(
	email: string,
	kind: "signup" | "email_change" = "signup"
): Promise<{ message?: string }> {
	const client = await createClient()
	const { error } = await client.auth.resend({ type: kind, email })
	if (error) {
		return {
			message:
				error.code === "over_email_send_rate_limit"
					? "Zu viele E-Mails. Bitte warte kurz und versuche es später erneut."
					: error.message,
		}
	}
	return {}
}

/** After the browser-side signInAnonymously(): depot + redirect. */
export async function startGuestRedirect() {
	const client = await createClient()
	const { data, error } = await client.auth.getUser()

	if (error || !data.user) {
		return { message: error?.message ?? "Gast-Sitzung nicht gefunden" }
	}
	if (!data.user.is_anonymous) {
		return { message: "Kein Gast-Zugang" }
	}

	// reuse the guest's depot (reload, second visit); guests get only one
	const existing = await client
		.schema("depots")
		.from("depots")
		.select("id")
		.contains("users", [data.user.id])
		.order("id")
		.limit(1)
		.maybeSingle()
	if (existing.error) {
		return { message: existing.error.message }
	}

	if (existing.data) {
		await setActiveDepotId(existing.data.id, data.user.id)
		revalidatePath("/", "layout")
		redirect("/")
	}

	const created = await createAndActivateDepot(client, data.user.id)
	if (created.message) return created
	redirect("/")
}

/** Turns the guest into a real account; the depot stays (same user id). */
export async function upgradeGuestRedirect(
	name: string,
	email: string,
	password: string,
	next?: string
) {
	const client = await createClient()
	const current = await client.auth.getUser()
	if (current.error || !current.data.user?.is_anonymous) {
		return { message: "Kein Gast-Zugang" }
	}

	const target = safeNext(next, "")
	const origin = (await headers()).get("origin")
	const { data, error } = await client.auth.updateUser(
		{ email, password, data: { name } },
		{
			emailRedirectTo:
				target && origin
					? `${origin}/confirm?next=${encodeURIComponent(target)}`
					: undefined,
		}
	)

	if (error) {
		if (
			error.code === "email_exists" ||
			/already (been )?registered/i.test(error.message)
		) {
			return {
				message:
					"Diese E-Mail ist bereits registriert. Logge dich stattdessen ein – dein Gast-Depot geht dabei verloren.",
			}
		}
		return { message: error.message }
	}

	// email verification enabled: the address is only pending
	if (data.user?.new_email) {
		return { pendingEmail: data.user.new_email, kind: "email_change" as const }
	}

	await client.auth.refreshSession()
	revalidatePath("/", "layout")
	redirect(safeNext(target))
}

export async function logout() {
	const client = await createClient()

	await clearActiveDepotId()
	await client.auth.signOut()
	revalidatePath("/", "layout")
	redirect("/login")
}
