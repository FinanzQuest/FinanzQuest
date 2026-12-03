"use server"

// Space dashboard actions. Every export is a public server action endpoint:
// each runs the checked database function with the caller's own session, the
// functions enforce users.can_manage_space (42501 otherwise).

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import { z } from "zod"
import type { AssetType } from "@/database/custom_types"
import { getServerClient } from "./auth"
import type { SpaceAssetListMode } from "./space_types"
import { positiveId, trimmedText, uuidString } from "./validation"

const assetTypeSchema = z.enum(["stock", "fund", "crypto", "bond", "commodity"])
const spaceSettingsSchema = z.object({
	name: trimmedText(60),
	domains: z.array(z.string().trim().max(253)).max(20),
	assetTypes: z.array(assetTypeSchema).min(1),
	listMode: z.enum(["allowlist", "blocklist"]),
	assetIds: z.array(positiveId).max(500),
})

type ActionResult<T = object> =
	| ({ error?: undefined } & T)
	| { error: { message: string } }

async function fail(error: { code?: string; message: string }): Promise<{
	error: { message: string }
}> {
	const t = await getTranslations("space.actions")
	return {
		error: {
			message:
				error.code === "42501"
					? t("noPermission")
					: error.code === "P0002"
						? t("notFound")
						: error.message,
		},
	}
}

async function users() {
	return (await getServerClient()).schema("users")
}

function refresh(spaceId: number) {
	revalidatePath(`/space/${spaceId}`, "layout")
}

export async function removeSpaceMember(
	spaceId: number,
	userId: string
): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	const parsedUser = uuidString.safeParse(userId)
	if (!parsedSpace.success || !parsedUser.success) {
		return { error: { message: t("invalidInput") } }
	}
	const { error } = await (await users()).rpc("remove_space_member", {
		p_space_id: parsedSpace.data,
		p_user_id: parsedUser.data,
	})
	if (error) return await fail(error)
	refresh(parsedSpace.data)
	return {}
}

/** Credits virtual cash to a depot of a member (depots.grant_reward). */
export async function grantSpaceReward(
	spaceId: number,
	depotId: number,
	amount: number
): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	const parsedDepot = positiveId.safeParse(depotId)
	if (!parsedSpace.success || !parsedDepot.success) {
		return { error: { message: t("invalidInput") } }
	}
	if (!Number.isInteger(amount) || amount === 0) {
		return { error: { message: t("integerAmount") } }
	}
	const client = await getServerClient()
	const { error } = await client
		.schema("depots")
		.rpc("grant_reward", { p_depot_id: parsedDepot.data, p_amount: amount })
	if (error) return await fail(error)
	refresh(parsedSpace.data)
	return {}
}

export async function saveSpaceSettings(
	spaceId: number,
	input: {
		name: string
		domains: string[]
		assetTypes: AssetType[]
		listMode: SpaceAssetListMode
		assetIds: number[]
	}
): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	const parsed = spaceSettingsSchema.safeParse(input)
	if (!parsedSpace.success || !parsed.success) {
		return { error: { message: t("invalidSettings") } }
	}
	// one RPC: settings and asset list change in the same transaction
	const { error } = await (await users()).rpc("update_space_settings", {
		p_space_id: parsedSpace.data,
		p_name: parsed.data.name,
		p_domains: parsed.data.domains,
		p_asset_types: parsed.data.assetTypes,
		p_list_mode: parsed.data.listMode,
		p_asset_ids: parsed.data.assetIds,
	})
	if (error) return await fail(error)
	revalidatePath("/", "layout")
	return {}
}

export async function rotateSpaceInvite(
	spaceId: number
): Promise<ActionResult<{ code: string }>> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	if (!parsedSpace.success) return { error: { message: t("invalidSpaceId") } }
	const { data, error } = await (await users()).rpc("rotate_space_invite", {
		p_space_id: parsedSpace.data,
	})
	if (error || typeof data !== "string") {
		return fail(error ?? { message: t("rotateFailed") })
	}
	refresh(parsedSpace.data)
	return { code: data }
}

export async function setSpaceInviteEnabled(
	spaceId: number,
	enabled: boolean
): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	const parsedEnabled = z.boolean().safeParse(enabled)
	if (!parsedSpace.success || !parsedEnabled.success) {
		return { error: { message: t("invalidInput") } }
	}
	const { error } = await (await users()).rpc("set_space_invite_enabled", {
		p_space_id: parsedSpace.data,
		p_enabled: parsedEnabled.data,
	})
	if (error) return await fail(error)
	refresh(parsedSpace.data)
	return {}
}

export async function archiveSpace(spaceId: number): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	if (!parsedSpace.success) return { error: { message: t("invalidSpaceId") } }
	const { error } = await (await users()).rpc("archive_space", {
		p_space_id: parsedSpace.data,
	})
	if (error) return await fail(error)
	revalidatePath("/", "layout")
	return {}
}

export async function unarchiveSpace(spaceId: number): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	if (!parsedSpace.success) return { error: { message: t("invalidSpaceId") } }
	const { error } = await (await users()).rpc("unarchive_space", {
		p_space_id: parsedSpace.data,
	})
	if (error) return await fail(error)
	revalidatePath("/", "layout")
	return {}
}

/** Permanent deletion; owner / platform admin only (enforced by the DB). */
export async function deleteSpace(spaceId: number): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	if (!parsedSpace.success) return { error: { message: t("invalidSpaceId") } }
	const { error } = await (await users()).rpc("delete_space", {
		p_space_id: parsedSpace.data,
	})
	if (error) return await fail(error)
	revalidatePath("/", "layout")
	return {}
}

export async function addSpaceAdmin(
	spaceId: number,
	userId: string
): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	const parsedUser = uuidString.safeParse(userId)
	if (!parsedSpace.success || !parsedUser.success) {
		return { error: { message: t("invalidInput") } }
	}
	const { error } = await (await users()).rpc("add_space_admin", {
		p_space_id: parsedSpace.data,
		p_user_id: parsedUser.data,
	})
	if (error) return await fail(error)
	refresh(parsedSpace.data)
	return {}
}

export async function removeSpaceAdmin(
	spaceId: number,
	userId: string
): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	const parsedUser = uuidString.safeParse(userId)
	if (!parsedSpace.success || !parsedUser.success) {
		return { error: { message: t("invalidInput") } }
	}
	const { error } = await (await users()).rpc("remove_space_admin", {
		p_space_id: parsedSpace.data,
		p_user_id: parsedUser.data,
	})
	if (error) return await fail(error)
	refresh(parsedSpace.data)
	return {}
}

export async function transferSpaceOwner(
	spaceId: number,
	userId: string
): Promise<ActionResult> {
	const t = await getTranslations("space.actions")
	const parsedSpace = positiveId.safeParse(spaceId)
	const parsedUser = uuidString.safeParse(userId)
	if (!parsedSpace.success || !parsedUser.success) {
		return { error: { message: t("invalidInput") } }
	}
	const { error } = await (await users()).rpc("transfer_space_owner", {
		p_space_id: parsedSpace.data,
		p_user_id: parsedUser.data,
	})
	if (error) return await fail(error)
	refresh(parsedSpace.data)
	return {}
}
