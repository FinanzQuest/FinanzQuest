"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import { z } from "zod"
import type { AssetType } from "@/database/custom_types"
import { getUser } from "@/lib/auth"
import { clearActiveDepotId } from "@/lib/depot_cookie/server"
import { verifySpaceKey } from "@/lib/space_keys"
import type { CreateSpaceRow, SpaceAssetListMode } from "@/lib/space_types"
import { createClient as createAdminClient } from "@/utils/supabase/admin"
import { ALL_ASSET_TYPES, normalizeDomain } from "./_components/types"

const tokenSchema = z.string().min(1).max(2048)

type Result<T> =
	| { res: T; error: null }
	| { res: null; error: { message: string } }

export interface SetupState {
	keyOk: boolean
	keyError: string | null
	loggedIn: boolean
	guest: boolean
	confirmed: boolean
	email: string | null
}

type ActionsT = Awaited<
	ReturnType<typeof getTranslations<"auth.spaces.actions">>
>

function keyMessage(message: string, t: ActionsT): string {
	return message === "Key expired"
		? t("keyExpired")
		: message === "Space key secret not configured"
			? t("notConfigured")
			: t("keyInvalid")
}

/** Early check for the wizard: key validity plus the caller's account state. */
export async function getSetupState(token: string): Promise<SetupState> {
	const parsedToken = tokenSchema.safeParse(token)
	const key = parsedToken.success
		? verifySpaceKey(parsedToken.data)
		: ({ res: null, error: { message: "Invalid key" } } as const)
	const [{ user }, t] = await Promise.all([
		getUser(),
		getTranslations("auth.spaces.actions"),
	])
	return {
		keyOk: key.error === null,
		keyError: key.error ? keyMessage(key.error.message, t) : null,
		loggedIn: user != null,
		guest: user?.is_anonymous === true,
		confirmed: user?.email_confirmed_at != null,
		email: user?.email ?? null,
	}
}

export interface CreateSpaceInput {
	token: string
	name: string
	domains: string[]
	assetTypes: AssetType[]
	listMode: SpaceAssetListMode
	assetIds: number[]
}

export async function createSpace(
	input: CreateSpaceInput
): Promise<Result<{ inviteCode: string; spaceId: number }>> {
	const t = await getTranslations("auth.spaces.actions")
	const fail = (message: string) => ({ res: null, error: { message } }) as const

	const key = verifySpaceKey(input.token)
	if (key.error) return fail(keyMessage(key.error.message, t))

	// creator comes from the user's own session, never from the input
	const { user } = await getUser()
	if (!user) return fail(t("loginRequired"))
	if (user.is_anonymous) {
		return fail(t("guestsCannotCreate"))
	}
	if (!user.email_confirmed_at) {
		return fail(t("confirmEmail"))
	}

	const name = typeof input.name === "string" ? input.name.trim() : ""
	if (name.length < 1 || name.length > 60) {
		return fail(t("nameLength"))
	}
	if (!Array.isArray(input.domains) || input.domains.length > 20) {
		return fail(t("invalidDomains"))
	}
	const domains: string[] = []
	for (const raw of input.domains) {
		const d = typeof raw === "string" ? normalizeDomain(raw) : null
		if (!d) return fail(t("invalidDomains"))
		if (!domains.includes(d)) domains.push(d)
	}
	if (
		!Array.isArray(input.assetTypes) ||
		input.assetTypes.length === 0 ||
		!input.assetTypes.every(t => (ALL_ASSET_TYPES as string[]).includes(t))
	) {
		return fail(t("pickAssetType"))
	}
	if (input.listMode !== "allowlist" && input.listMode !== "blocklist") {
		return fail(t("invalidListMode"))
	}
	if (
		!Array.isArray(input.assetIds) ||
		input.assetIds.length > 500 ||
		!input.assetIds.every(id => Number.isSafeInteger(id) && id > 0)
	) {
		return fail(t("invalidAssetList"))
	}

	let data: CreateSpaceRow[] | null
	let error: { message: string } | null
	try {
		const admin = await createAdminClient()
		const res = await admin.schema("users").rpc("create_space", {
			p_key_id: key.res.kid,
			p_key_expires_at: new Date(key.res.exp * 1000).toISOString(),
			p_creator: user.id,
			p_name: name,
			p_domains: domains,
			p_asset_types: input.assetTypes,
			p_list_mode: input.listMode,
			p_asset_ids: [...new Set(input.assetIds)],
		})
		data = res.data
		error = res.error
	} catch {
		return fail(t("createFailed"))
	}
	const row = data?.[0]
	if (error || !row) {
		console.error("create_space failed", error?.message)
		return fail(t("createFailedKeyUsed"))
	}

	// depots moved into the new space: the cookie may point at an old one
	await clearActiveDepotId()
	revalidatePath("/", "layout")
	return {
		res: { inviteCode: row.invite_code, spaceId: row.space_id },
		error: null,
	}
}
