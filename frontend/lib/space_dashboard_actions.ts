"use server"

// Space dashboard actions. Every export is a public server action endpoint:
// each runs the checked database function with the caller's own session, the
// functions enforce users.can_manage_space (42501 otherwise).

import { revalidatePath } from "next/cache"
import type { AssetType } from "@/database/custom_types"
import { getServerClient } from "./auth"
import type { SpaceAssetListMode } from "./space_types"

type ActionResult<T = object> =
	| ({ error?: undefined } & T)
	| { error: { message: string } }

function fail(error: { code?: string; message: string }): {
	error: { message: string }
} {
	return {
		error: {
			message:
				error.code === "42501"
					? "Keine Berechtigung."
					: error.code === "P0002"
						? "Nicht gefunden."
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
	const { error } = await (await users()).rpc("remove_space_member", {
		p_space_id: spaceId,
		p_user_id: userId,
	})
	if (error) return fail(error)
	refresh(spaceId)
	return {}
}

/** Credits virtual cash to a depot of a member (depots.grant_reward). */
export async function grantSpaceReward(
	spaceId: number,
	depotId: number,
	amount: number
): Promise<ActionResult> {
	if (!Number.isInteger(amount) || amount === 0) {
		return { error: { message: "Bitte gib einen ganzzahligen Betrag ein." } }
	}
	const client = await getServerClient()
	const { error } = await client
		.schema("depots")
		.rpc("grant_reward", { p_depot_id: depotId, p_amount: amount })
	if (error) return fail(error)
	refresh(spaceId)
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
	// one RPC: settings and asset list change in the same transaction
	const { error } = await (await users()).rpc("update_space_settings", {
		p_space_id: spaceId,
		p_name: input.name.trim(),
		p_domains: input.domains,
		p_asset_types: input.assetTypes,
		p_list_mode: input.listMode,
		p_asset_ids: input.assetIds,
	})
	if (error) return fail(error)
	revalidatePath("/", "layout")
	return {}
}

export async function rotateSpaceInvite(
	spaceId: number
): Promise<ActionResult<{ code: string }>> {
	const { data, error } = await (await users()).rpc("rotate_space_invite", {
		p_space_id: spaceId,
	})
	if (error || typeof data !== "string") {
		return fail(error ?? { message: "Link konnte nicht erneuert werden." })
	}
	refresh(spaceId)
	return { code: data }
}

export async function setSpaceInviteEnabled(
	spaceId: number,
	enabled: boolean
): Promise<ActionResult> {
	const { error } = await (await users()).rpc("set_space_invite_enabled", {
		p_space_id: spaceId,
		p_enabled: enabled,
	})
	if (error) return fail(error)
	refresh(spaceId)
	return {}
}

export async function archiveSpace(spaceId: number): Promise<ActionResult> {
	const { error } = await (await users()).rpc("archive_space", {
		p_space_id: spaceId,
	})
	if (error) return fail(error)
	revalidatePath("/", "layout")
	return {}
}

export async function unarchiveSpace(spaceId: number): Promise<ActionResult> {
	const { error } = await (await users()).rpc("unarchive_space", {
		p_space_id: spaceId,
	})
	if (error) return fail(error)
	revalidatePath("/", "layout")
	return {}
}

/** Permanent deletion; owner / platform admin only (enforced by the DB). */
export async function deleteSpace(spaceId: number): Promise<ActionResult> {
	const { error } = await (await users()).rpc("delete_space", {
		p_space_id: spaceId,
	})
	if (error) return fail(error)
	revalidatePath("/", "layout")
	return {}
}

export async function addSpaceAdmin(
	spaceId: number,
	userId: string
): Promise<ActionResult> {
	const { error } = await (await users()).rpc("add_space_admin", {
		p_space_id: spaceId,
		p_user_id: userId,
	})
	if (error) return fail(error)
	refresh(spaceId)
	return {}
}

export async function removeSpaceAdmin(
	spaceId: number,
	userId: string
): Promise<ActionResult> {
	const { error } = await (await users()).rpc("remove_space_admin", {
		p_space_id: spaceId,
		p_user_id: userId,
	})
	if (error) return fail(error)
	refresh(spaceId)
	return {}
}

export async function transferSpaceOwner(
	spaceId: number,
	userId: string
): Promise<ActionResult> {
	const { error } = await (await users()).rpc("transfer_space_owner", {
		p_space_id: spaceId,
		p_user_id: userId,
	})
	if (error) return fail(error)
	refresh(spaceId)
	return {}
}
