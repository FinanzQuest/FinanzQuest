"use client"

import { zodResolver } from "@hookform/resolvers/zod"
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

const schema = z
	.object({
		current: z.string().min(1, { error: "Bitte gib dein Passwort ein" }),
		password,
		confirm: password,
	})
	.superRefine(({ password, confirm }, ctx) => {
		if (password === confirm) return
		ctx.addIssue({
			code: "custom",
			error: "Die Passwörter stimmen nicht überein",
			path: ["confirm"],
		})
	})

function PasswordForm({ close }: { close: () => void }) {
	const form = useForm<z.infer<typeof schema>>({
		resolver: zodResolver(schema),
		defaultValues: { current: "", password: "", confirm: "" },
	})
	async function onSubmit(data: z.infer<typeof schema>) {
		const res = await updatePassword(data.current, data.password)
		if (res.error) {
			toast("Speichern fehlgeschlagen", { description: res.error.message })
			return
		}
		toast("Passwort geändert")
		close()
	}
	const fields = [
		{ name: "current", label: "Aktuelles Passwort" },
		{ name: "password", label: "Neues Passwort" },
		{ name: "confirm", label: "Neues Passwort bestätigen" },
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
					Passwort ändern
				</Button>
			</form>
		</Form>
	)
}

export function PasswordDialog() {
	return (
		<EditDialog title="Passwort ändern">
			{close => <PasswordForm close={close} />}
		</EditDialog>
	)
}
