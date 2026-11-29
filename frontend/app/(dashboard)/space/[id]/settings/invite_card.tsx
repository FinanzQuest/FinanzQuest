"use client"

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
				toast.success("Neuer Einladungslink erstellt")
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
				<CardTitle>Einladungslink</CardTitle>
				<CardDescription>
					Wer den Link öffnet und ein bestätigtes Konto hat, kann dem Space
					beitreten.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				{link ? (
					<code className="rounded-md bg-muted p-2 text-sm break-all">
						{link}
					</code>
				) : (
					<p className="text-sm text-muted-foreground">
						Noch kein Link. Erstelle einen mit „Neuer Link“.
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
								.then(() => toast.success("Link kopiert"))
								.catch(() => toast.error("Kopieren nicht möglich"))
						}}
					>
						Link kopieren
					</Button>
					<Button
						variant="outline"
						disabled={archived || pending}
						onClick={() => (invite ? setConfirmRotate(true) : rotate())}
					>
						Neuer Link
					</Button>
					<div className="ml-auto flex items-center gap-2">
						<Label htmlFor="invite-enabled">Beitritt erlaubt</Label>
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
				title="Neuen Link erstellen"
				description="Der bisherige Link funktioniert danach nicht mehr. Bestehende Mitglieder bleiben im Space."
				cancel="Abbrechen"
				confirm="Neuer Link"
				onConfirm={rotate}
			/>
		</Card>
	)
}
