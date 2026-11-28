"use server"

// Platform-admin actions for space setup keys. Every export is a public
// endpoint: the admin role is re-checked with the caller's own session, and
// the RPCs check it again in the database.

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { hasSpecialRoles } from "@/lib/db"
import { mintSpaceKey } from "@/lib/space_keys"
import { untyped } from "@/lib/space_types"
import { createClient } from "@/utils/supabase/server"

type Result<T> =
	| { res: T; error: null }
	| { res: null; error: { message: string } }

async function requireAdmin() {
	const client = await createClient()
	const { error, hasPermission } = await hasSpecialRoles(["admin"], client)
	if (error || !hasPermission) {
		return {
			client: null,
			error: { message: error?.message ?? "Keine Berechtigung" },
		}
	}
	return { client, error: null }
}

/** Mints a key; the setup link is returned once and never stored. */
export async function mintSpaceKeyAction(input: {
	note: string
	expiresAt: string | null
}): Promise<Result<string>> {
	const checked = await requireAdmin()
	if (checked.error) return { res: null, error: checked.error }

	const note = (input.note ?? "").trim().slice(0, 200)
	const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null
	if (expiresAt && Number.isNaN(expiresAt.getTime())) {
		return { res: null, error: { message: "Ungültiges Ablaufdatum" } }
	}
	if (expiresAt && expiresAt.getTime() <= Date.now()) {
		return {
			res: null,
			error: { message: "Das Ablaufdatum liegt in der Vergangenheit" },
		}
	}

	const kid = crypto.randomUUID()
	const users = untyped(checked.client).schema("users")
	const { error } = await users.rpc("record_space_key", {
		p_key_id: kid,
		p_expires_at: expiresAt ? expiresAt.toISOString() : null,
		p_note: note,
	})
	if (error) return { res: null, error: { message: error.message } }

	// Keys without an expiry get a long-lived token (the ledger has no expiry).
	const exp = expiresAt
		? Math.floor(expiresAt.getTime() / 1000)
		: Math.floor(Date.now() / 1000) + 10 * 365 * 24 * 3600
	const minted = mintSpaceKey({ kid, exp, note })
	if (minted.error) {
		// Don't leave an unusable key in the ledger.
		await users.rpc("revoke_space_key", { p_key_id: kid })
		revalidatePath("/admin/spaces")
		return { res: null, error: { message: minted.error.message } }
	}

	const origin = (await headers()).get("origin")
	const base = origin ?? process.env.NEXT_PUBLIC_SITE_URL ?? ""
	revalidatePath("/admin/spaces")
	return { res: `${base}/spaces/new#key=${minted.res}`, error: null }
}

export async function revokeSpaceKeyAction(
	keyId: string
): Promise<{ error: { message: string } | null }> {
	const checked = await requireAdmin()
	if (checked.error) return { error: checked.error }
	const { error } = await untyped(checked.client)
		.schema("users")
		.rpc("revoke_space_key", { p_key_id: keyId })
	if (error) return { error: { message: error.message } }
	revalidatePath("/admin/spaces")
	return { error: null }
}
