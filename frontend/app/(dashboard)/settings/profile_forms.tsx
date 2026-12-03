"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { resendConfirmation } from "@/app/(auth)/actions"
import { email, name } from "@/app/(auth)/signup/form_schema"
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
import { updateEmail, updateName } from "./actions"
import { EditDialog } from "./edit_dialog"

function SubmitRow({ busy }: { busy: boolean }) {
	const t = useTranslations("settings.edit")
	return (
		<Button type="submit" className="w-full" disabled={busy}>
			{t("save")}
		</Button>
	)
}

const nameForm = z.object({ name })

function NameForm({ initial, close }: { initial: string; close: () => void }) {
	const t = useTranslations("settings.profile")
	const tEdit = useTranslations("settings.edit")
	const form = useForm<z.infer<typeof nameForm>>({
		resolver: zodResolver(nameForm),
		defaultValues: { name: initial },
	})
	async function onSubmit(data: z.infer<typeof nameForm>) {
		const res = await updateName(data.name)
		if (res.error) {
			toast(tEdit("saveFailed"), { description: res.error.message })
			return
		}
		toast(t("nameChanged"))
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
							<FormLabel>{t("name")}</FormLabel>
							<FormControl>
								<Input type="text" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<SubmitRow busy={form.formState.isSubmitting} />
			</form>
		</Form>
	)
}

export function NameDialog({ initial }: { initial: string }) {
	const t = useTranslations("settings.profile")
	return (
		<EditDialog title={t("nameDialogTitle")}>
			{close => <NameForm initial={initial} close={close} />}
		</EditDialog>
	)
}

const emailForm = z.object({ email })

function EmailForm({ close }: { close: () => void }) {
	const t = useTranslations("settings.profile")
	const tEdit = useTranslations("settings.edit")
	const form = useForm<z.infer<typeof emailForm>>({
		resolver: zodResolver(emailForm),
		defaultValues: { email: "" },
	})
	async function onSubmit(data: z.infer<typeof emailForm>) {
		const res = await updateEmail(data.email)
		if (res.error) {
			toast(tEdit("saveFailed"), { description: res.error.message })
			return
		}
		toast(t("confirmationSent"), {
			description: t("confirmationSentDescription"),
		})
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
					name="email"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("newEmail")}</FormLabel>
							<FormControl>
								<Input type="email" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<SubmitRow busy={form.formState.isSubmitting} />
			</form>
		</Form>
	)
}

export function EmailDialog() {
	const t = useTranslations("settings.profile")
	return (
		<EditDialog
			title={t("emailDialogTitle")}
			description={t("emailDialogDescription")}
		>
			{close => <EmailForm close={close} />}
		</EditDialog>
	)
}

/** "Confirmation pending" note with a resend button. */
export function PendingEmail({ newEmail }: { newEmail: string }) {
	const t = useTranslations("settings.profile")
	const [busy, setBusy] = useState(false)
	async function resend() {
		setBusy(true)
		const res = await resendConfirmation(newEmail, "email_change")
		setBusy(false)
		toast(res.message ? t("resendFailed") : t("resendSent"), {
			description: res.message ?? t("checkInbox"),
		})
	}
	return (
		<div className="mt-1 flex flex-row flex-wrap items-center gap-2 text-xs text-muted-foreground">
			<span>{t("pending", { email: newEmail })}</span>
			<Button
				variant="link"
				size="sm"
				className="h-auto p-0 text-xs"
				disabled={busy}
				onClick={resend}
			>
				{t("resend")}
			</Button>
		</div>
	)
}
