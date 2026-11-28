"use client"

import { X } from "lucide-react"
import { useState } from "react"
import AssetPickerDialog from "@/components/asset_picker_dialog"
import { Badge } from "@/components/ui/badge"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { Asset } from "@/database/custom_types"
import type { SpaceAssetListMode } from "@/lib/space_types"

const MAX_ASSETS = 500

export function AssetListSlide({
	mode,
	assets,
	onModeChange,
	onAssetsChange,
}: {
	mode: SpaceAssetListMode
	assets: Asset[]
	onModeChange: (mode: SpaceAssetListMode) => void
	onAssetsChange: (assets: Asset[]) => void
}) {
	// remounts the picker after each pick so it shows its empty prompt again
	const [pickerKey, setPickerKey] = useState(0)

	return (
		<div className="flex flex-col gap-4">
			<ToggleGroup
				value={[mode]}
				onValueChange={v => {
					const next = v[0]
					if (next === "allowlist" || next === "blocklist") onModeChange(next)
				}}
				variant="outline"
				className="w-full"
			>
				<ToggleGroupItem value="blocklist" className="flex-1">
					Sperrliste
				</ToggleGroupItem>
				<ToggleGroupItem value="allowlist" className="flex-1">
					Erlaubnisliste
				</ToggleGroupItem>
			</ToggleGroup>
			<p className="text-sm text-muted-foreground">
				{mode === "blocklist"
					? "Alle Wertpapiere der erlaubten Anlageklassen sind handelbar, außer den unten gewählten."
					: "Nur die unten gewählten Wertpapiere sind handelbar (innerhalb der erlaubten Anlageklassen)."}
			</p>
			<AssetPickerDialog
				key={pickerKey}
				onValueChange={asset => {
					if (
						assets.some(a => a.id === asset.id) ||
						assets.length >= MAX_ASSETS
					) {
						return
					}
					onAssetsChange([...assets, asset])
					setPickerKey(k => k + 1)
				}}
			/>
			<div className="flex flex-wrap gap-2">
				{assets.map(a => (
					<Badge key={a.id} variant="secondary" className="gap-1">
						{a.symbol}
						<button
							type="button"
							aria-label={`${a.symbol} entfernen`}
							onClick={() => onAssetsChange(assets.filter(x => x.id !== a.id))}
						>
							<X className="size-3" />
						</button>
					</Badge>
				))}
			</div>
			{mode === "allowlist" && assets.length === 0 ? (
				<p className="text-sm text-destructive">
					Eine leere Erlaubnisliste sperrt alle Wertpapiere.
				</p>
			) : null}
		</div>
	)
}
