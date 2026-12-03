"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMemo, useState } from "react"
import { useTranslations } from "next-intl"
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

type Messages = { required: string; max: string }

const makeRenameSchema = (m: Messages) =>
	z.object({
		name: z.string().trim().min(1, { error: m.required }).max(100, {
			error: m.max,
		}),
	})
// empty: the database picks a random friendly name
const makeCreateSchema = (m: Messages) =>
	z.object({ name: z.string().trim().max(100, { error: m.max }) })

function useSchemas() {
	const t = useTranslations("settings.depots")
	return useMemo(() => {
		const m = { required: t("nameRequired"), max: t("nameMax") }
		return { rename: makeRenameSchema(m), create: makeCreateSchema(m) }
	}, [t])
}

function NameForm({
	initial,
	submitLabel,
	schema,
	onSave,
	close,
}: {
	initial: string
	submitLabel: string
	schema: ReturnType<typeof makeRenameSchema | typeof makeCreateSchema>
	onSave: (name: string) => Promise<{ error?: { message: string } }>
	close: () => void
}) {
	const t = useTranslations("settings.depots")
	const form = useForm<{ name: string }>({
		resolver: zodResolver(schema),
		defaultValues: { name: initial },
	})
	async function onSubmit(data: { name: string }) {
		const res = await onSave(data.name)
		if (res.error) {
			toast(t("saveFailed"), { description: res.error.message })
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
							<FormLabel>{t("nameLabel")}</FormLabel>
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
	const t = useTranslations("settings.depots")
	const schemas = useSchemas()
	return (
		<EditDialog title={t("renameTitle")} label={t("rename")}>
			{close => (
				<NameForm
					initial={name}
					submitLabel={t("save")}
					schema={schemas.rename}
					onSave={value => renameDepot(depotId, value)}
					close={close}
				/>
			)}
		</EditDialog>
	)
}

export function CreateDepotDialog() {
	const t = useTranslations("settings.depots")
	const schemas = useSchemas()
	return (
		<EditDialog
			title={t("createTitle")}
			description={t("createDescription")}
			label={t("createTitle")}
		>
			{close => (
				<NameForm
					initial=""
					submitLabel={t("create")}
					schema={schemas.create}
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
	const t = useTranslations("settings.depots")
	const [open, setOpen] = useState(false)
	const label = shared ? t("leave") : t("delete")
	async function confirm() {
		const res = await deleteDepot(depotId)
		if (res?.error) {
			toast(shared ? t("leaveFailed") : t("deleteFailed"), { description: res.error.message })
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
				title={
					shared ? t("leaveTitle", { name }) : t("deleteTitle", { name })
				}
				description={
					shared ? t("leaveDescription") : t("deleteDescription")
				}
				confirm={label}
				destructive
				cancel={t("cancel")}
				onConfirm={confirm}
			/>
		</>
	)
}
