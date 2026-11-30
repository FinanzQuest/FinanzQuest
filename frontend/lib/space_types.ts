import type { Database } from "@/database/types"

// Derived UI types on top of the generated users-schema types.
type Users = Database["users"]

export type SpaceAssetListMode = Users["Enums"]["asset_list_mode"]

export type MySpaceRow = Users["Functions"]["my_space"]["Returns"][number]

export type SpaceInviteInfoRow =
	Database["api"]["Functions"]["space_invite_info"]["Returns"][number]

export type CreateSpaceRow =
	Users["Functions"]["create_space"]["Returns"][number]

/** users.space_creation_keys row as read by platform admins. */
export type SpaceCreationKeyRow = Omit<
	Users["Tables"]["space_creation_keys"]["Row"],
	"minted_by"
>

/** users.space_members_overview(p_space_id) row (dashboard members table). */
export type SpaceMemberRow =
	Users["Functions"]["space_members_overview"]["Returns"][number]

/** users.spaces row as a manager reads it (dashboard). */
export type SpaceRow = Pick<
	Users["Tables"]["spaces"]["Row"],
	| "id"
	| "name"
	| "is_public"
	| "allowed_email_domains"
	| "allowed_asset_types"
	| "asset_list_mode"
	| "archived_at"
>

/** users.space_invites row (managers only). */
export type SpaceInviteRow = Pick<
	Users["Tables"]["space_invites"]["Row"],
	"code" | "enabled"
>

/** A space the caller manages (switcher entry). */
export interface ManagedSpace {
	id: number
	name: string
	archived: boolean
}
