"use client"

import { useTranslations } from "next-intl"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function NameSlide({
	value,
	onChange,
}: {
	value: string
	onChange: (name: string) => void
}) {
	const t = useTranslations("auth.spaces.nameSlide")
	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor="space-name">{t("label")}</Label>
			<Input
				id="space-name"
				value={value}
				maxLength={60}
				placeholder={t("placeholder")}
				onChange={e => onChange(e.target.value)}
			/>
			<p className="text-sm text-muted-foreground">{t("hint")}</p>
		</div>
	)
}
