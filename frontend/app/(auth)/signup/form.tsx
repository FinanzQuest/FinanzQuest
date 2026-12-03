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
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
	resendConfirmation,
	signUpRedirect,
	upgradeGuestRedirect,
} from "../actions"
import GuestButton from "../guest_button"
import { formSchema, zodErrorMap } from "./form_schema"

export default function SignUpForm({
	mode = "signup",
	title,
}: {
	/** "upgrade": the viewer is a guest; the account keeps their depot */
	mode?: "signup" | "upgrade"
	title: string
}) {
	const t = useTranslations("auth.signup")
	const ta = useTranslations("auth")
	const tv = useTranslations("validation")
	const next = useSearchParams().get("next")
	const form = useForm<z.infer<typeof formSchema>>({
		resolver: zodResolver(formSchema, { error: zodErrorMap(tv, ta) }),
		defaultValues: {
			fullName: "",
			email: "",
			password: "",
			confirmPassword: "",
		},
	})

	const [pending, setPending] = useState<{
		email: string
		kind: "signup" | "email_change"
	} | null>(null)
	const [resending, setResending] = useState(false)

	async function resend() {
		if (!pending) return
		setResending(true)
		const res = await resendConfirmation(pending.email, pending.kind)
		setResending(false)
		toast(res.message ? t("resendFailedTitle") : t("resendSentTitle"), {
			description: res.message ?? t("resendSentDescription"),
		})
	}

	async function onSubmit(data: z.infer<typeof formSchema>) {
		const result =
			mode === "upgrade"
				? await upgradeGuestRedirect(
						data.fullName,
						data.email,
						data.password,
						next ?? undefined
					)
				: await signUpRedirect(
						data.fullName,
						data.email,
						data.password,
						next ?? undefined
					)

		if (result && "pendingEmail" in result && result.pendingEmail) {
			setPending({
				email: result.pendingEmail,
				kind: "kind" in result && result.kind ? result.kind : "signup",
			})
			return
		}
		if (result && "message" in result) {
			toast(t("failedTitle"), {
				description: result.message,
			})
		}
	}

	if (pending) {
		return (
			<>
				<CardHeader className="text-center">
					<CardTitle>{t("checkInboxTitle")}</CardTitle>
					<CardDescription>
						{t.rich("checkInboxBody", {
							email: pending.email,
							b: chunks => (
								<span className="font-medium text-foreground">{chunks}</span>
							),
						})}
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-2">
					<Button
						type="button"
						variant="outline"
						disabled={resending}
						onClick={resend}
					>
						{t("resend")}
					</Button>
				</CardContent>
			</>
		)
	}

	return (
		<>
			<CardHeader className="text-center">
				<CardTitle>{title}</CardTitle>
				<CardDescription>{t("subtitle")}</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-2">
				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						className="space-y-8 flex flex-col gap-0"
					>
						<FormField
							control={form.control}
							name="fullName"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{t("nameLabel")}</FormLabel>
									<FormControl>
										<Input
											type="text"
											placeholder={t("namePlaceholder")}
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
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
								<FormItem className="mb-2">
									<FormLabel>{t("passwordLabel")}</FormLabel>
									<FormMessage />
									<FormControl>
										<Input
											type="password"
											placeholder={t("passwordPlaceholder")}
											{...field}
										/>
									</FormControl>
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="confirmPassword"
							render={({ field }) => (
								<FormItem>
									<FormControl>
										<Input
											type="password"
											placeholder={t("confirmPasswordPlaceholder")}
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="termsAccepted"
							render={({ field }) => (
								<FormItem className="flex flex-row items-start space-x-3 space-y-0">
									<FormControl>
										<Checkbox
											checked={field.value}
											onCheckedChange={field.onChange}
										/>
									</FormControl>
									<FormLabel>
										{t.rich("termsAccept", {
											link: chunks => (
												<Link
													className="underline underline-offset-2"
													href={"/terms"}
												>
													{chunks}
												</Link>
											),
										})}
									</FormLabel>
									<FormMessage />
								</FormItem>
							)}
						/>

						<Button className="w-full mx-auto" type="submit">
							{mode === "upgrade" ? t("submitUpgrade") : t("submitSignup")}
						</Button>
						{mode === "signup" && <GuestButton />}
						<span className="text-muted-foreground text-sm text-center">
							{t("alreadyRegistered")}{" "}
							<Link
								className="underline underline-offset-2"
								href={
									next ? `/login?next=${encodeURIComponent(next)}` : "/login"
								}
							>
								{t("loginLink")}
							</Link>
						</span>
					</form>
				</Form>
			</CardContent>
		</>
	)
}
