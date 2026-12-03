import { getTranslations } from "next-intl/server"
import { ErrorCard } from "@/components/cards/cards"
import type { Asset } from "@/database/custom_types"
import { getServerClient } from "@/lib/auth"
import { getSpace } from "@/lib/space_dashboard"
import { parseSpaceId } from "../space_id"
import { DangerZone, TrashState } from "./danger_zone"
import { InviteCard } from "./invite_card"
import { SettingsForm } from "./settings_form"

export default async function Page(props: { params: Promise<{ id: string }> }) {
	const t = await getTranslations("space")
	const spaceId = parseSpaceId((await props.params).id)
	if (spaceId === null) return <ErrorCard error={new Error(t("invalidId"))} />

	const client = await getServerClient()
	const users = client.schema("users")
	const [space, list, invite, ownerRights] = await Promise.all([
		getSpace(client, spaceId),
		users.from("space_asset_list").select("asset_id").eq("space_id", spaceId),
		users
			.from("space_invites")
			.select("code, enabled")
			.eq("space_id", spaceId)
			.maybeSingle(),
		users.rpc("has_space_owner_rights", {
			p_space_id: spaceId,
		}),
	])
	if (space.error) return <ErrorCard error={new Error(space.error.message)} />
	if (list.error) return <ErrorCard error={new Error(list.error.message)} />
	if (invite.error) {
		return <ErrorCard error={new Error(invite.error.message)} />
	}
	const ids = list.data.map(r => r.asset_id)
	let assets: Asset[] = []
	if (ids.length > 0) {
		const res = await client
			.schema("api")
			.from("assets")
			.select("*")
			.in("id", ids)
		if (res.error) return <ErrorCard error={new Error(res.error.message)} />
		assets = res.data
	}

	const s = space.res
	const isOwner = ownerRights.data === true
	const archived = s.archived_at !== null
	return (
		<div className="flex flex-col gap-6">
			{!s.is_public && (
				<InviteCard spaceId={s.id} invite={invite.data} archived={archived} />
			)}
			<SettingsForm
				key={`${s.name}|${s.allowed_email_domains}|${s.allowed_asset_types}|${s.asset_list_mode}|${ids}`}
				spaceId={s.id}
				archived={archived}
				initial={{
					name: s.name,
					domains: s.allowed_email_domains,
					assetTypes: s.allowed_asset_types,
					listMode: s.asset_list_mode,
					assets,
				}}
			/>
			{!s.is_public && !archived && isOwner && (
				<DangerZone spaceId={s.id} name={s.name} />
			)}
			{!s.is_public && archived && (
				<TrashState spaceId={s.id} name={s.name} canDelete={isOwner} />
			)}
		</div>
	)
}
