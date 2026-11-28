import type { SupabaseClient } from "@supabase/supabase-js"

// Hand-typed results of the space RPCs (database/types.ts is not regenerated
// yet). Source: dbinit/04-functions/users/{my_space,create_space,join_space,
// record_space_key}.sql and api/space_invite_info.sql.

export type SpaceAssetListMode = "allowlist" | "blocklist"

export interface MySpaceRow {
	id: number
	name: string
	is_public: boolean
	/** the caller manages this space */
	is_admin: boolean
	allowed_asset_types: string[]
	asset_list_mode: SpaceAssetListMode
	asset_ids: number[]
}

export interface SpaceInviteInfoRow {
	name: string
	allowed_email_domains: string[] | null
	is_archived: boolean
	is_enabled: boolean
}

export interface CreateSpaceRow {
	space_id: number
	invite_code: string
}

/** users.space_creation_keys row as read by platform admins. */
export interface SpaceCreationKeyRow {
	key_id: string
	minted_at: string
	expires_at: string | null
	note: string | null
	redeemed_at: string | null
	redeemed_by: string | null
	space_id: number | null
	revoked_at: string | null
}

/** Untyped view of a typed client for objects missing in database/types.ts. */
export const untyped = (client: object) => client as unknown as SupabaseClient
