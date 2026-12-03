"use client"

import { useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { AssetListSlide } from "@/app/(auth)/spaces/new/_components/asset_list_slide"
import { AssetTypesSlide } from "@/app/(auth)/spaces/new/_components/asset_types_slide"
import { DomainsSlide } from "@/app/(auth)/spaces/new/_components/domains_slide"
import { NameSlide } from "@/app/(auth)/spaces/new/_components/name_slide"
import type { SpaceSettingsDraft } from "@/app/(auth)/spaces/new/_components/types"
import { Button } from "@/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { saveSpaceSettings } from "@/lib/space_dashboard_actions"

export function SettingsForm({
	spaceId,
	archived,
	initial,
}: {
	spaceId: number
	archived: boolean
	initial: SpaceSettingsDraft
}) {
	const t = useTranslations("space.settings.form")
	const [draft, setDraft] = useState(initial)
	const [pending, startTransition] = useTransition()
	const router = useRouter()
	const patch = (p: Partial<SpaceSettingsDraft>) =>
		setDraft(d => ({ ...d, ...p }))
	const valid = draft.name.trim().length >= 1 && draft.assetTypes.length >= 1

	function save() {
		startTransition(async () => {
			const { error } = await saveSpaceSettings(spaceId, {
				name: draft.name,
				domains: draft.domains,
				assetTypes: draft.assetTypes,
				listMode: draft.listMode,
				assetIds: draft.assets.map(a => a.id),
			})
			if (error) toast.error(error.message)
			else {
				toast.success(t("saved"))
				router.refresh()
			}
		})
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>{t("title")}</CardTitle>
				<CardDescription>
					{t("description")}
				</CardDescription>
			</CardHeader>
			<CardContent>
				<fieldset
					disabled={archived || pending}
					className="flex flex-col gap-6"
				>
					<NameSlide value={draft.name} onChange={name => patch({ name })} />
					<Separator />
					<DomainsSlide
						value={draft.domains}
						onChange={domains => patch({ domains })}
					/>
					<Separator />
					<AssetTypesSlide
						value={draft.assetTypes}
						onChange={assetTypes => patch({ assetTypes })}
					/>
					<Separator />
					<AssetListSlide
						mode={draft.listMode}
						assets={draft.assets}
						onModeChange={listMode => patch({ listMode })}
						onAssetsChange={assets => patch({ assets })}
					/>
				</fieldset>
			</CardContent>
			<CardFooter className="justify-end">
				<Button disabled={archived || pending || !valid} onClick={save}>
					{pending ? t("saving") : t("save")}
				</Button>
			</CardFooter>
		</Card>
	)
}
