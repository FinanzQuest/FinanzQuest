"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function NameSlide({
	value,
	onChange,
}: {
	value: string
	onChange: (name: string) => void
}) {
	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor="space-name">Name des Spaces</Label>
			<Input
				id="space-name"
				value={value}
				maxLength={60}
				placeholder="z. B. Klasse 10b"
				onChange={e => onChange(e.target.value)}
			/>
			<p className="text-sm text-muted-foreground">
				Mitglieder sehen diesen Namen beim Beitreten (1 bis 60 Zeichen).
			</p>
		</div>
	)
}
