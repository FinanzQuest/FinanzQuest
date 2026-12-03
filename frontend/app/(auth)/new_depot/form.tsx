"use client"

import { useTranslations } from "next-intl"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createFirstDepot } from "../actions"

export default function Inner() {
	const t = useTranslations("auth.newDepot")
	const [name, setName] = useState("")
	const [pending, startTransition] = useTransition()

	function onSubmit(event: React.FormEvent) {
		event.preventDefault()
		startTransition(async () => {
			const { message } = await createFirstDepot(name)
			if (message) {
				toast(message)
				return
			}
			// full page load: the client router cache still maps "/" to /new_depot
			window.location.replace("/")
		})
	}

	return (
		<form className="flex flex-col gap-4" onSubmit={onSubmit}>
			<div className="flex flex-col gap-2">
				<Label htmlFor="depot-name">{t("nameLabel")}</Label>
				<Input
					id="depot-name"
					value={name}
					maxLength={40}
					placeholder={t("namePlaceholder")}
					onChange={event => setName(event.target.value)}
				/>
				<span className="text-xs text-muted-foreground">{t("nameHint")}</span>
			</div>
			<Button type="submit" disabled={pending}>
				{pending ? t("submitting") : t("submit")}
			</Button>
		</form>
	)
}
