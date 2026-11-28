"use client"

import { useEffect, useState } from "react"
import { Switch } from "@/components/ui/switch"
import { isSoundEnabled, playSound, setSoundEnabled } from "@/lib/sounds"
import { SettingsRow } from "./rows"

export function SoundToggle() {
	const [enabled, setEnabled] = useState(true)

	useEffect(() => {
		setEnabled(isSoundEnabled())
	}, [])

	return (
		<SettingsRow
			label="Sounds"
			action={
				<Switch
					aria-label="Sounds"
					checked={enabled}
					onCheckedChange={checked => {
						setEnabled(checked)
						setSoundEnabled(checked)
						if (checked) playSound("reward")
					}}
				/>
			}
		>
			Töne bei Käufen, Verkäufen und Lektionen
		</SettingsRow>
	)
}
