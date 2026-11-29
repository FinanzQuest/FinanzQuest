"use client"

import { X } from "lucide-react"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { normalizeDomain } from "./types"

const MAX_DOMAINS = 20

export function DomainsSlide({
	value,
	onChange,
}: {
	value: string[]
	onChange: (domains: string[]) => void
}) {
	const [text, setText] = useState("")
	const [error, setError] = useState<string | null>(null)

	function commit(raw: string) {
		const parts = raw.split(/[\s,;]+/).filter(Boolean)
		if (parts.length === 0) return
		const next = [...value]
		for (const part of parts) {
			const d = normalizeDomain(part)
			if (!d) {
				setError(`"${part}" ist keine gültige Domain.`)
				return
			}
			if (!next.includes(d)) next.push(d)
		}
		if (next.length > MAX_DOMAINS) {
			setError(`Maximal ${MAX_DOMAINS} Domains.`)
			return
		}
		setError(null)
		setText("")
		onChange(next)
	}

	return (
		<div className="flex flex-col gap-3">
			<Label htmlFor="space-domains">Erlaubte E-Mail-Domains</Label>
			<div className="flex gap-2">
				<Input
					id="space-domains"
					value={text}
					placeholder="schule.de"
					onChange={e => setText(e.target.value)}
					onKeyDown={e => {
						if (e.key === "Enter" || e.key === ",") {
							e.preventDefault()
							commit(text)
						}
					}}
					onBlur={() => commit(text)}
				/>
				<Button type="button" variant="outline" onClick={() => commit(text)}>
					Hinzufügen
				</Button>
			</div>
			{error ? <p className="text-sm text-destructive">{error}</p> : null}
			<div className="flex flex-wrap gap-2">
				{value.map(d => (
					<Badge key={d} variant="secondary" className="gap-1">
						{d}
						<button
							type="button"
							aria-label={`${d} entfernen`}
							onClick={() => onChange(value.filter(x => x !== d))}
						>
							<X className="size-3" />
						</button>
					</Badge>
				))}
			</div>
			<p className="text-sm text-muted-foreground">
				{value.length === 0
					? "Keine Einschränkung: alle E-Mail-Adressen dürfen beitreten."
					: "Nur Adressen dieser Domains dürfen beitreten."}
			</p>
		</div>
	)
}
