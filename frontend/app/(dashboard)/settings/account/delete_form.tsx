"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { deleteAccount } from "../actions"

/** Guests confirm by typing the confirm word, regular users with their password. */
export function DeleteAccountForm({ isGuest }: { isGuest: boolean }) {
	const t = useTranslations("settings.account")
	const word = t("confirmWord")
	const [value, setValue] = useState("")
	const [busy, setBusy] = useState(false)
	const ready = isGuest ? value.trim() === word : value.length > 0

	async function onSubmit(event: React.FormEvent) {
		event.preventDefault()
		setBusy(true)
		const res = await deleteAccount(value)
		// on success the action redirects and never returns here
		setBusy(false)
		if (res?.error) {
			toast(t("failed"), { description: res.error.message })
		}
	}

	return (
		<form onSubmit={onSubmit} className="flex flex-col gap-4">
			<div className="flex flex-col gap-2">
				<Label htmlFor="confirm">
					{isGuest
						? t("guestLabel", { word })
						: t("passwordLabel")}
				</Label>
				<Input
					id="confirm"
					type={isGuest ? "text" : "password"}
					autoComplete="off"
					value={value}
					onChange={event => setValue(event.target.value)}
				/>
			</div>
			<Button
				type="submit"
				variant="destructive"
				disabled={!ready || busy}
				className="self-start"
			>
				{t("submit")}
			</Button>
		</form>
	)
}
