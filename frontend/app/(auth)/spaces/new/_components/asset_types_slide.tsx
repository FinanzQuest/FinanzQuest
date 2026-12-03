"use client"

import { useTranslations } from "next-intl"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import type { AssetType } from "@/database/custom_types"
import { ALL_ASSET_TYPES } from "./types"

export function AssetTypesSlide({
	value,
	onChange,
}: {
	value: AssetType[]
	onChange: (types: AssetType[]) => void
}) {
	const t = useTranslations("auth.spaces")
	const tType = useTranslations("asset.types")
	return (
		<div className="flex flex-col gap-3">
			<p className="text-sm text-muted-foreground">
				{t("assetTypesSlide.question")}
			</p>
			{ALL_ASSET_TYPES.map(type => (
				<div key={type} className="flex items-center justify-between gap-3">
					<Label htmlFor={`type-${type}`}>{tType(type)}</Label>
					<Switch
						id={`type-${type}`}
						checked={value.includes(type)}
						onCheckedChange={checked =>
							onChange(
								checked ? [...value, type] : value.filter(x => x !== type)
							)
						}
					/>
				</div>
			))}
		</div>
	)
}
