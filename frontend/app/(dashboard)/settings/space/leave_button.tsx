"use client"

import { useState } from "react"
import { toast } from "sonner"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import { Button } from "@/components/ui/button"
import { leaveSpace } from "./actions"

export function LeaveButton({ name }: { name: string }) {
	const [open, setOpen] = useState(false)
	const [busy, setBusy] = useState(false)

	async function onConfirm() {
		setBusy(true)
		const res = await leaveSpace()
		// on success the action redirects and never returns here
		setBusy(false)
		if (res?.error) {
			toast("Austreten fehlgeschlagen", { description: res.error.message })
		}
	}

	return (
		<>
			<Button
				variant="destructive"
				disabled={busy}
				className="self-start"
				onClick={() => setOpen(true)}
			>
				Space verlassen
			</Button>
			<SimpleAlertDialog
				open={open}
				onOpenChange={setOpen}
				title={`„${name}“ verlassen?`}
				description="Deine Depots wechseln zurück in den öffentlichen Bereich."
				cancel="Abbrechen"
				confirm="Verlassen"
				destructive
				onConfirm={onConfirm}
			/>
		</>
	)
}
