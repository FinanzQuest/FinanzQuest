"use client"

import { X } from "lucide-react"
import { useTranslations } from "next-intl"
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
	const t = useTranslations("auth.spaces.domainsSlide")
	const [text, setText] = useState("")
	const [error, setError] = useState<string | null>(null)

	function commit(raw: string) {
		const parts = raw.split(/[\s,;]+/).filter(Boolean)
		if (parts.length === 0) return
		const next = [...value]
		for (const part of parts) {
			const d = normalizeDomain(part)
			if (!d) {
				setError(t("invalid", { part }))
				return
			}
			if (!next.includes(d)) next.push(d)
		}
		if (next.length > MAX_DOMAINS) {
			setError(t("max", { max: MAX_DOMAINS }))
			return
		}
		setError(null)
		setText("")
		onChange(next)
	}

	return (
		<div className="flex flex-col gap-3">
			<Label htmlFor="space-domains">{t("label")}</Label>
			<div className="flex gap-2">
				<Input
					id="space-domains"
					value={text}
					placeholder={t("placeholder")}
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
					{t("add")}
				</Button>
			</div>
			{error ? <p className="text-sm text-destructive">{error}</p> : null}
			<div className="flex flex-wrap gap-2">
				{value.map(d => (
					<Badge key={d} variant="secondary" className="gap-1">
						{d}
						<button
							type="button"
							aria-label={t("remove", { domain: d })}
							onClick={() => onChange(value.filter(x => x !== d))}
						>
							<X className="size-3" />
						</button>
					</Badge>
				))}
			</div>
			<p className="text-sm text-muted-foreground">
				{value.length === 0 ? t("none") : t("restricted")}
			</p>
		</div>
	)
}
