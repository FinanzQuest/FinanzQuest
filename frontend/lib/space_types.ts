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
	space_id: number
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

/** users.space_members_overview(p_space_id) row (dashboard members table). */
export interface SpaceMemberRow {
	user_id: string
	email: string | null
	user_name: string | null
	joined_at: string | null
	is_space_admin: boolean
	is_owner: boolean
	depot_ids: number[]
	total_value: number
	xp_total: number
	lessons_completed: number
	last_active_day: string | null
	/** most recently created depot of the member in this space */
	active_depot_id: number | null
	active_value: number | null
	/** profit_from_start / cash_start of the active depot (0.05 = +5 %) */
	active_return: number | null
	/** leaderboard rank of the active depot (all depots of the space) */
	space_rank: number | null
	/** effective tutorial streak in days */
	streak: number
}

/** users.spaces row as a manager reads it (dashboard). */
export interface SpaceRow {
	id: number
	name: string
	is_public: boolean
	allowed_email_domains: string[]
	allowed_asset_types: string[]
	asset_list_mode: SpaceAssetListMode
	archived_at: string | null
}

/** users.space_invites row (managers only). */
export interface SpaceInviteRow {
	code: string
	enabled: boolean
}

/** A space the caller manages (switcher entry). */
export interface ManagedSpace {
	id: number
	name: string
	archived: boolean
}

/** Untyped view of a typed client for objects missing in database/types.ts. */
export const untyped = (client: object) => client as unknown as SupabaseClient
