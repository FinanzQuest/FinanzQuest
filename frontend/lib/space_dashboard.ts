import "server-only"
import { getTranslations } from "next-intl/server"
import type { Client } from "@/database/custom_types"
import type { ManagedSpace, SpaceRow } from "./space_types"

type Result<T> =
	| { res: T; error: null }
	| { res: null; error: { message: string } }

/**
 * Spaces the user is a space admin of (users.space_admins), active ones
 * first. Per request, never cached. Platform admins without an admin row are
 * not listed; they open /space/<id> from the admin overview.
 */
export async function getManagedSpaces(
	client: Client,
	userId: string
): Promise<Result<ManagedSpace[]>> {
	const users = client.schema("users")
	const admins = await users
		.from("space_admins")
		.select("space_id")
		.eq("user_id", userId)
	if (admins.error) return { res: null, error: admins.error }
	const ids = admins.data.map(a => a.space_id)
	if (ids.length === 0) return { res: [], error: null }
	const spaces = await users
		.from("spaces")
		.select("id, name, archived_at")
		.in("id", ids)
		.order("name")
	if (spaces.error) return { res: null, error: spaces.error }
	const rows = spaces.data.map(s => ({
		id: s.id,
		name: s.name,
		archived: s.archived_at !== null,
	}))
	rows.sort((a, b) => Number(a.archived) - Number(b.archived))
	return { res: rows, error: null }
}

/** One space as the caller may read it (RLS: members and managers). */
export async function getSpace(
	client: Client,
	id: number
): Promise<Result<SpaceRow>> {
	const { data, error } = await client
		.schema("users")
		.from("spaces")
		.select(
			"id, name, is_public, allowed_email_domains, allowed_asset_types, asset_list_mode, archived_at"
		)
		.eq("id", id)
		.maybeSingle()
	if (error) return { res: null, error }
	if (!data)
		return {
			res: null,
			error: { message: (await getTranslations("space"))("spaceNotFound") },
		}
	return { res: data, error: null }
}
