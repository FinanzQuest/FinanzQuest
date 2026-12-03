"use client"

import { useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { useEffect, useState, useTransition } from "react"
import { toast } from "sonner"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import { Button } from "@/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
	rotateSpaceInvite,
	setSpaceInviteEnabled,
} from "@/lib/space_dashboard_actions"
import type { SpaceInviteRow } from "@/lib/space_types"

export function InviteCard({
	spaceId,
	invite,
	archived,
}: {
	spaceId: number
	invite: SpaceInviteRow | null
	archived: boolean
}) {
	const t = useTranslations("space.settings.invite")
	const [confirmRotate, setConfirmRotate] = useState(false)
	const [origin, setOrigin] = useState("")
	const [pending, startTransition] = useTransition()
	const router = useRouter()
	useEffect(() => setOrigin(window.location.origin), [])
	const link = invite ? `${origin}/join/${invite.code}` : null

	function rotate() {
		startTransition(async () => {
			const { error } = await rotateSpaceInvite(spaceId)
			if (error) toast.error(error.message)
			else {
				toast.success(t("rotated"))
				router.refresh()
			}
		})
	}

	function toggle(enabled: boolean) {
		startTransition(async () => {
			const { error } = await setSpaceInviteEnabled(spaceId, enabled)
			if (error) toast.error(error.message)
			else router.refresh()
		})
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>{t("title")}</CardTitle>
				<CardDescription>
					{t("description")}
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				{link ? (
					<code className="rounded-md bg-muted p-2 text-sm break-all">
						{link}
					</code>
				) : (
					<p className="text-sm text-muted-foreground">
						{t("noLink")}
					</p>
				)}
				<div className="flex flex-wrap items-center gap-3">
					<Button
						variant="outline"
						disabled={!link}
						onClick={() => {
							if (!link) return
							navigator.clipboard
								.writeText(link)
								.then(() => toast.success(t("copied")))
								.catch(() => toast.error(t("copyFailed")))
						}}
					>
						{t("copy")}
					</Button>
					<Button
						variant="outline"
						disabled={archived || pending}
						onClick={() => (invite ? setConfirmRotate(true) : rotate())}
					>
						{t("newLink")}
					</Button>
					<div className="ml-auto flex items-center gap-2">
						<Label htmlFor="invite-enabled">{t("joinAllowed")}</Label>
						<Switch
							id="invite-enabled"
							checked={invite?.enabled ?? false}
							disabled={archived || pending || !invite}
							onCheckedChange={toggle}
						/>
					</div>
				</div>
			</CardContent>
			<SimpleAlertDialog
				open={confirmRotate}
				onOpenChange={setConfirmRotate}
				title={t("confirmTitle")}
				description={t("confirmDescription")}
				cancel={t("cancel")}
				confirm={t("newLink")}
				onConfirm={rotate}
			/>
		</Card>
	)
}
