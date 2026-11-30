"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import { Button } from "@/components/ui/button"
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { createDepot, deleteDepot, renameDepot } from "../actions"
import { EditDialog } from "../edit_dialog"

const nameField = z
	.string()
	.trim()
	.min(1, { error: "Bitte gib einen Namen ein" })
	.max(100, { error: "Maximal 100 Zeichen" })

const renameSchema = z.object({ name: nameField })
// empty: the database picks a random friendly name
const createSchema = z.object({
	name: z.string().trim().max(100, { error: "Maximal 100 Zeichen" }),
})

function NameForm({
	initial,
	submitLabel,
	schema,
	onSave,
	close,
}: {
	initial: string
	submitLabel: string
	schema: typeof renameSchema | typeof createSchema
	onSave: (name: string) => Promise<{ error?: { message: string } }>
	close: () => void
}) {
	const form = useForm<{ name: string }>({
		resolver: zodResolver(schema),
		defaultValues: { name: initial },
	})
	async function onSubmit(data: { name: string }) {
		const res = await onSave(data.name)
		if (res.error) {
			toast("Speichern fehlgeschlagen", { description: res.error.message })
			return
		}
		close()
	}
	return (
		<Form {...form}>
			<form
				onSubmit={form.handleSubmit(onSubmit)}
				className="flex flex-col gap-4"
			>
				<FormField
					control={form.control}
					name="name"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Depotname</FormLabel>
							<FormControl>
								<Input type="text" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button
					type="submit"
					className="w-full"
					disabled={form.formState.isSubmitting}
				>
					{submitLabel}
				</Button>
			</form>
		</Form>
	)
}

export function RenameDepotDialog({
	depotId,
	name,
}: {
	depotId: number
	name: string
}) {
	return (
		<EditDialog title="Depot umbenennen" label="Umbenennen">
			{close => (
				<NameForm
					initial={name}
					submitLabel="Speichern"
					schema={renameSchema}
					onSave={value => renameDepot(depotId, value)}
					close={close}
				/>
			)}
		</EditDialog>
	)
}

export function CreateDepotDialog() {
	return (
		<EditDialog
			title="Neues Depot"
			description="Ohne Namen vergeben wir einen zufälligen."
			label="Neues Depot"
		>
			{close => (
				<NameForm
					initial=""
					submitLabel="Erstellen"
					schema={createSchema}
					onSave={createDepot}
					close={close}
				/>
			)}
		</EditDialog>
	)
}

/** Deletes a solo depot or leaves a shared one (label by member count). */
export function DeleteDepotButton({
	depotId,
	name,
	shared,
}: {
	depotId: number
	name: string
	shared: boolean
}) {
	const [open, setOpen] = useState(false)
	const label = shared ? "Verlassen" : "Löschen"
	async function confirm() {
		const res = await deleteDepot(depotId)
		if (res?.error) {
			toast(`${label} fehlgeschlagen`, { description: res.error.message })
		}
	}
	return (
		<>
			<Button variant="outline" size="sm" onClick={() => setOpen(true)}>
				{label}
			</Button>
			<SimpleAlertDialog
				open={open}
				onOpenChange={setOpen}
				title={shared ? `„${name}“ verlassen?` : `„${name}“ löschen?`}
				description={
					shared
						? "Du wirst aus diesem gemeinsamen Depot entfernt. Es bleibt für die anderen Mitglieder bestehen."
						: "Das Depot mit allen Positionen und Transaktionen wird endgültig gelöscht."
				}
				confirm={label}
				destructive
				cancel="Abbrechen"
				onConfirm={confirm}
			/>
		</>
	)
}
