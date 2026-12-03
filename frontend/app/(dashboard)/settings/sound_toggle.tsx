"use client"

import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { Switch } from "@/components/ui/switch"
import { isSoundEnabled, playSound, setSoundEnabled } from "@/lib/sounds"
import { SettingsRow } from "./rows"

export function SoundToggle() {
	const t = useTranslations("settings.sound")
	const [enabled, setEnabled] = useState(true)

	useEffect(() => {
		setEnabled(isSoundEnabled())
	}, [])

	return (
		<SettingsRow
			label={t("label")}
			action={
				<Switch
					aria-label={t("label")}
					checked={enabled}
					onCheckedChange={checked => {
						setEnabled(checked)
						setSoundEnabled(checked)
						if (checked) playSound("reward")
					}}
				/>
			}
		>
			{t("description")}
		</SettingsRow>
	)
}
