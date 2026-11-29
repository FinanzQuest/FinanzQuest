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
import {
	archiveSpace,
	deleteSpace,
	unarchiveSpace,
} from "@/lib/space_dashboard_actions"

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
			toast.success("Space in den Papierkorb verschoben")
			setOpen(false)
			router.refresh()
		})
	}

	return (
		<Card className="border-destructive/50">
			<CardHeader>
				<CardTitle>Space in den Papierkorb</CardTitle>
				<CardDescription>
					Alle Mitglieder wechseln mit ihren Depots in den öffentlichen Space,
					der Einladungslink wird deaktiviert. Du kannst den Space später
					wiederherstellen.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Button variant="destructive" onClick={() => setOpen(true)}>
					In den Papierkorb
				</Button>
			</CardContent>
			<SimpleDialog
				title="Space wirklich in den Papierkorb verschieben?"
				description="Die Mitglieder wechseln sofort in den öffentlichen Space und kommen bei einer Wiederherstellung nicht automatisch zurück."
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
						{pending ? "Wird verschoben …" : "In den Papierkorb"}
					</Button>
				</div>
			</SimpleDialog>
		</Card>
	)
}

export function TrashState({
	spaceId,
	name,
	canDelete,
}: {
	spaceId: number
	name: string
	/** users.has_space_owner_rights: owner or platform admin */
	canDelete: boolean
}) {
	const [open, setOpen] = useState(false)
	const [typed, setTyped] = useState("")
	const [pending, startTransition] = useTransition()
	const router = useRouter()

	function restore() {
		startTransition(async () => {
			const { error } = await unarchiveSpace(spaceId)
			if (error) {
				toast.error(error.message)
				return
			}
			toast.success("Space wiederhergestellt")
			router.refresh()
		})
	}

	function remove() {
		startTransition(async () => {
			const { error } = await deleteSpace(spaceId)
			if (error) {
				toast.error(error.message)
				return
			}
			toast.success("Space endgültig gelöscht")
			setOpen(false)
			router.replace("/")
			router.refresh()
		})
	}

	return (
		<Card className="border-destructive/50">
			<CardHeader>
				<CardTitle>Dieser Space ist im Papierkorb</CardTitle>
				<CardDescription>
					Die Mitglieder sind in den öffentlichen Space gewechselt und kommen
					nach einer Wiederherstellung nicht automatisch zurück. Der
					Einladungslink bleibt deaktiviert, bis du ihn wieder erlaubst.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-wrap gap-3">
				<Button variant="outline" disabled={pending} onClick={restore}>
					{pending && !open ? "Wird wiederhergestellt …" : "Wiederherstellen"}
				</Button>
				{canDelete && (
					<Button variant="destructive" onClick={() => setOpen(true)}>
						Endgültig löschen
					</Button>
				)}
			</CardContent>
			<SimpleDialog
				title="Space endgültig löschen?"
				description="Der Space und seine Einstellungen werden unwiderruflich gelöscht."
				open={open}
				onOpenChange={o => {
					setOpen(o)
					if (!o) setTyped("")
				}}
			>
				<div className="flex flex-col gap-3">
					<Label htmlFor="delete-confirm">
						Tippe zur Bestätigung den Namen: <strong>{name}</strong>
					</Label>
					<Input
						id="delete-confirm"
						value={typed}
						onChange={e => setTyped(e.target.value)}
					/>
					<Button
						variant="destructive"
						disabled={typed.trim() !== name || pending}
						onClick={remove}
					>
						{pending ? "Wird gelöscht …" : "Endgültig löschen"}
					</Button>
				</div>
			</SimpleDialog>
		</Card>
	)
}
