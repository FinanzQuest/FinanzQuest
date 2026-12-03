"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"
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
import { loginRedirect, resendConfirmation } from "../actions"
import GuestButton from "../guest_button"
import { zodErrorMap } from "../signup/form_schema"
import { formSchema } from "./form_schema"

export default function LoginForm() {
	const t = useTranslations("auth.login")
	const ta = useTranslations("auth")
	const tv = useTranslations("validation")
	const next = useSearchParams().get("next")
	const form = useForm<z.infer<typeof formSchema>>({
		resolver: zodResolver(formSchema, { error: zodErrorMap(tv, ta) }),
		defaultValues: {
			email: "",
			password: "",
			rememberUser: true,
		},
	})

	const [unconfirmed, setUnconfirmed] = useState(false)

	async function onSubmit(data: z.infer<typeof formSchema>) {
		const error = await loginRedirect(
			data.email,
			data.password,
			next ?? undefined
		)

		setUnconfirmed(error?.unconfirmed === true)
		if (error) {
			toast(t("failedTitle"), {
				description: error.message,
			})
			return
		}
	}

	async function resend() {
		const res = await resendConfirmation(form.getValues("email"))
		toast(res.message ? t("resendFailedTitle") : t("resendSentTitle"), {
			description: res.message ?? t("resendSentDescription"),
		})
	}

	return (
		<Form {...form}>
			<form
				onSubmit={form.handleSubmit(onSubmit)}
				className="space-y-8 flex flex-col gap-0"
			>
				<FormField
					control={form.control}
					name="email"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("emailLabel")}</FormLabel>
							<FormControl>
								<Input
									type="email"
									placeholder={t("emailPlaceholder")}
									{...field}
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<FormField
					control={form.control}
					name="password"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("passwordLabel")}</FormLabel>
							<FormControl>
								<Input
									type="password"
									placeholder={t("passwordPlaceholder")}
									{...field}
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<Button className="w-full mx-auto" type="submit">
					{t("submit")}
				</Button>
				{unconfirmed && (
					<Button type="button" variant="outline" onClick={resend}>
						{t("resend")}
					</Button>
				)}
				<GuestButton />
				<span className="text-muted-foreground text-sm text-center">
					{t("noAccount")}{" "}
					<Link
						className={"underline underline-offset-2"}
						href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"}
					>
						{t("signupLink")}
					</Link>
				</span>
			</form>
		</Form>
	)
}
