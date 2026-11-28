"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import SimpleDialog from "@/components/simple_dialog"
import { Button } from "@/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { archiveSpace } from "@/lib/space_dashboard_actions"

export function DangerZone({
	spaceId,
	name,
}: {
	spaceId: number
	name: string
}) {
	const [open, setOpen] = useState(false)
	const [typed, setTyped] = useState("")
	const [pending, startTransition] = useTransition()
	const router = useRouter()

	function archive() {
		startTransition(async () => {
			const { error } = await archiveSpace(spaceId)
			if (error) {
				toast.error(error.message)
				return
			}
			toast.success("Space archiviert")
			setOpen(false)
			router.refresh()
		})
	}

	return (
		<Card className="border-destructive/50">
			<CardHeader>
				<CardTitle>Space archivieren</CardTitle>
				<CardDescription>
					Alle Mitglieder wechseln mit ihren Depots in den öffentlichen Space,
					der Einladungslink wird deaktiviert.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Button variant="destructive" onClick={() => setOpen(true)}>
					Space archivieren
				</Button>
			</CardContent>
			<SimpleDialog
				title="Space wirklich archivieren?"
				description="Das lässt sich nicht rückgängig machen."
				open={open}
				onOpenChange={o => {
					setOpen(o)
					if (!o) setTyped("")
				}}
			>
				<div className="flex flex-col gap-3">
					<Label htmlFor="archive-confirm">
						Tippe zur Bestätigung den Namen: <strong>{name}</strong>
					</Label>
					<Input
						id="archive-confirm"
						value={typed}
						onChange={e => setTyped(e.target.value)}
					/>
					<Button
						variant="destructive"
						disabled={typed.trim() !== name || pending}
						onClick={archive}
					>
						{pending ? "Wird archiviert …" : "Endgültig archivieren"}
					</Button>
				</div>
			</SimpleDialog>
		</Card>
	)
}
