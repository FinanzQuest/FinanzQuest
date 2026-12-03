"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import { Button } from "@/components/ui/button"
import { leaveSpace } from "./actions"

export function LeaveButton({ name }: { name: string }) {
	const t = useTranslations("settings.space")
	const [open, setOpen] = useState(false)
	const [busy, setBusy] = useState(false)

	async function onConfirm() {
		setBusy(true)
		const res = await leaveSpace()
		// on success the action redirects and never returns here
		setBusy(false)
		if (res?.error) {
			toast(t("leaveFailed"), { description: res.error.message })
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
				{t("leave")}
			</Button>
			<SimpleAlertDialog
				open={open}
				onOpenChange={setOpen}
				title={t("leaveTitle", { name })}
				description={t("leaveDescription")}
				cancel={t("cancel")}
				confirm={t("confirm")}
				destructive
				onConfirm={onConfirm}
			/>
		</>
	)
}
