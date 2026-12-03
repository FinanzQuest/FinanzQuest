"use client"

import { useTranslations } from "next-intl"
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
	const t = useTranslations("space.settings.danger")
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
			toast.success(t("archived"))
			setOpen(false)
			router.refresh()
		})
	}

	return (
		<Card className="border-destructive/50">
			<CardHeader>
				<CardTitle>{t("title")}</CardTitle>
				<CardDescription>
					{t("description")}
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Button variant="destructive" onClick={() => setOpen(true)}>
					{t("toTrash")}
				</Button>
			</CardContent>
			<SimpleDialog
				title={t("dialogTitle")}
				description={t("dialogDescription")}
				open={open}
				onOpenChange={o => {
					setOpen(o)
					if (!o) setTyped("")
				}}
			>
				<div className="flex flex-col gap-3">
					<Label htmlFor="archive-confirm">
						{t.rich("typeName", { name, b: c => <strong>{c}</strong> })}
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
						{pending ? t("moving") : t("toTrash")}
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
	const t = useTranslations("space.settings.trash")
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
			toast.success(t("restored"))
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
			toast.success(t("deleted"))
			setOpen(false)
			router.replace("/")
			router.refresh()
		})
	}

	return (
		<Card className="border-destructive/50">
			<CardHeader>
				<CardTitle>{t("title")}</CardTitle>
				<CardDescription>
					{t("description")}
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-wrap gap-3">
				<Button variant="outline" disabled={pending} onClick={restore}>
					{pending && !open ? t("restoring") : t("restore")}
				</Button>
				{canDelete && (
					<Button variant="destructive" onClick={() => setOpen(true)}>
						{t("delete")}
					</Button>
				)}
			</CardContent>
			<SimpleDialog
				title={t("dialogTitle")}
				description={t("dialogDescription")}
				open={open}
				onOpenChange={o => {
					setOpen(o)
					if (!o) setTyped("")
				}}
			>
				<div className="flex flex-col gap-3">
					<Label htmlFor="delete-confirm">
						{t.rich("typeName", { name, b: c => <strong>{c}</strong> })}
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
						{pending ? t("deleting") : t("delete")}
					</Button>
				</div>
			</SimpleDialog>
		</Card>
	)
}
