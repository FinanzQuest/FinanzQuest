"use client"

import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import type { AssetType } from "@/database/custom_types"
import { asset_type_display } from "@/lib/util"
import { ALL_ASSET_TYPES } from "./types"

export function AssetTypesSlide({
	value,
	onChange,
}: {
	value: AssetType[]
	onChange: (types: AssetType[]) => void
}) {
	return (
		<div className="flex flex-col gap-3">
			<p className="text-sm text-muted-foreground">
				Welche Anlageklassen dürfen im Space gehandelt werden?
			</p>
			{ALL_ASSET_TYPES.map(t => (
				<div key={t} className="flex items-center justify-between gap-3">
					<Label htmlFor={`type-${t}`}>{asset_type_display(t) ?? t}</Label>
					<Switch
						id={`type-${t}`}
						checked={value.includes(t)}
						onCheckedChange={checked =>
							onChange(checked ? [...value, t] : value.filter(x => x !== t))
						}
					/>
				</div>
			))}
		</div>
	)
}
