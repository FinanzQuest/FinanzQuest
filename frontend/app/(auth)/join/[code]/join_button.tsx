"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { joinSpace } from "./actions"

export function JoinButton({ code, name }: { code: string; name: string }) {
	const [busy, setBusy] = useState(false)

	async function onClick() {
		setBusy(true)
		const res = await joinSpace(code)
		// on success the action redirects and never returns here
		setBusy(false)
		if (res?.error) {
			toast("Beitritt fehlgeschlagen", { description: res.error.message })
		}
	}

	return (
		<Button onClick={onClick} disabled={busy} className="w-full">
			„{name}“ beitreten
		</Button>
	)
}
