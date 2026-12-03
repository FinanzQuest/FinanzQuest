"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useMemo } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { password } from "@/app/(auth)/signup/form_schema"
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
import { updatePassword } from "../actions"
import { EditDialog } from "../edit_dialog"

type Messages = { currentRequired: string; mismatch: string }

const makeSchema = (messages: Messages) =>
	z
		.object({
			current: z.string().min(1, { error: messages.currentRequired }),
			password,
			confirm: password,
		})
		.superRefine(({ password, confirm }, ctx) => {
			if (password === confirm) return
			ctx.addIssue({
				code: "custom",
				error: messages.mismatch,
				path: ["confirm"],
			})
		})

type Values = z.infer<ReturnType<typeof makeSchema>>

function PasswordForm({ close }: { close: () => void }) {
	const t = useTranslations("settings.password")
	const tEdit = useTranslations("settings.edit")
	const schema = useMemo(
		() =>
			makeSchema({
				currentRequired: t("currentRequired"),
				mismatch: t("mismatch"),
			}),
		[t]
	)
	const form = useForm<Values>({
		resolver: zodResolver(schema),
		defaultValues: { current: "", password: "", confirm: "" },
	})
	async function onSubmit(data: Values) {
		const res = await updatePassword(data.current, data.password)
		if (res.error) {
			toast(tEdit("saveFailed"), { description: res.error.message })
			return
		}
		toast(t("changed"))
		close()
	}
	const fields = [
		{ name: "current", label: t("current") },
		{ name: "password", label: t("new") },
		{ name: "confirm", label: t("confirm") },
	] as const
	return (
		<Form {...form}>
			<form
				onSubmit={form.handleSubmit(onSubmit)}
				className="flex flex-col gap-4"
			>
				{fields.map(item => (
					<FormField
						key={item.name}
						control={form.control}
						name={item.name}
						render={({ field }) => (
							<FormItem>
								<FormLabel>{item.label}</FormLabel>
								<FormControl>
									<Input type="password" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				))}
				<Button
					type="submit"
					className="w-full"
					disabled={form.formState.isSubmitting}
				>
					{t("submit")}
				</Button>
			</form>
		</Form>
	)
}

export function PasswordDialog() {
	const t = useTranslations("settings.password")
	return (
		<EditDialog title={t("dialogTitle")}>
			{close => <PasswordForm close={close} />}
		</EditDialog>
	)
}
