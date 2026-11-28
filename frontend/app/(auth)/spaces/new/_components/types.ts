import type { Asset, AssetType } from "@/database/custom_types"
import type { SpaceAssetListMode } from "@/lib/space_types"

export const ALL_ASSET_TYPES: AssetType[] = [
	"stock",
	"fund",
	"bond",
	"crypto",
	"commodity",
]

export interface SpaceSettingsDraft {
	name: string
	domains: string[]
	assetTypes: AssetType[]
	listMode: SpaceAssetListMode
	assets: Asset[]
}

export const EMPTY_DRAFT: SpaceSettingsDraft = {
	name: "",
	domains: [],
	assetTypes: ALL_ASSET_TYPES,
	listMode: "blocklist",
	assets: [],
}

const DOMAIN_RE =
	/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/

/** lowercase, no leading @ / whitespace; null if it is not a plausible domain */
export function normalizeDomain(raw: string): string | null {
	const d = raw.trim().replace(/^@+/, "").toLowerCase()
	if (d.length > 253) return null
	return DOMAIN_RE.test(d) ? d : null
}
