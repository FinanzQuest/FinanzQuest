"use server"

// Platform-admin actions for space setup keys. Every export is a public
// endpoint: the admin role is re-checked with the caller's own session, and
// the RPCs check it again in the database.

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { getTranslations } from "next-intl/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/require_admin"
import { mintSpaceKey } from "@/lib/space_keys"
import { positiveId, uuidString } from "@/lib/validation"

const mintKeySchema = z.object({
	note: z.string().trim().max(200).optional().default(""),
	expiresAt: z.string().nullable().optional().default(null),
})

type Result<T> =
	| { res: T; error: null }
	| { res: null; error: { message: string } }

/** Mints a key; the setup link is returned once and never stored. */
export async function mintSpaceKeyAction(input: {
	note: string
	expiresAt: string | null
}): Promise<Result<string>> {
	const t = await getTranslations("space.adminActions")
	const parsed = mintKeySchema.safeParse(input)
	if (!parsed.success) {
		return { res: null, error: { message: t("invalidInput") } }
	}

	const checked = await requireAdmin()
	if (checked.error) return { res: null, error: checked.error }

	const note = parsed.data.note
	const expiresAt = parsed.data.expiresAt
		? new Date(parsed.data.expiresAt)
		: null
	if (expiresAt && Number.isNaN(expiresAt.getTime())) {
		return { res: null, error: { message: t("invalidExpiry") } }
	}
	if (expiresAt && expiresAt.getTime() <= Date.now()) {
		return {
			res: null,
			error: { message: t("expiryPast") },
		}
	}

	const kid = crypto.randomUUID()
	const users = checked.client.schema("users")
	const { error } = await users.rpc("record_space_key", {
		p_key_id: kid,
		// nullable in SQL, generated as string
		p_expires_at: expiresAt?.toISOString() as string,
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
	const t = await getTranslations("space.adminActions")
	const parsed = uuidString.safeParse(keyId)
	if (!parsed.success) return { error: { message: t("invalidKeyId") } }
	const checked = await requireAdmin()
	if (checked.error) return { error: checked.error }
	const { error } = await checked.client
		.schema("users")
		.rpc("revoke_space_key", { p_key_id: parsed.data })
	if (error) return { error: { message: error.message } }
	revalidatePath("/admin/spaces")
	return { error: null }
}

type SpaceRpc = "archive_space" | "unarchive_space" | "delete_space"

async function spaceAdminRpc(
	fn: SpaceRpc,
	spaceId: number
): Promise<{ error: { message: string } | null }> {
	const t = await getTranslations("space.adminActions")
	const parsed = positiveId.safeParse(spaceId)
	if (!parsed.success) return { error: { message: t("invalidSpaceId") } }
	const checked = await requireAdmin()
	if (checked.error) return { error: checked.error }
	const { error } = await checked.client
		.schema("users")
		.rpc(fn, { p_space_id: parsed.data })
	if (error) return { error: { message: error.message } }
	revalidatePath("/", "layout")
	return { error: null }
}

export async function archiveSpaceAdminAction(spaceId: number) {
	return spaceAdminRpc("archive_space", spaceId)
}

export async function unarchiveSpaceAction(spaceId: number) {
	return spaceAdminRpc("unarchive_space", spaceId)
}

export async function deleteSpaceAction(spaceId: number) {
	return spaceAdminRpc("delete_space", spaceId)
}
