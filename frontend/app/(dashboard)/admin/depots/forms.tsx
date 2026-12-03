import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useForm } from "react-hook-form"
import { z } from "zod"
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

export function RewardForm({
	onSubmit,
}: {
	onSubmit?: (amount: number) => void
}) {
	const t = useTranslations("admin.forms")
	const formSchema = z.object({
		amount: z.coerce.number<number>({ error: t("invalidNumber") }).min(1),
	})

	const form = useForm<z.infer<typeof formSchema>>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			amount: 1,
		},
	})

	return (
		<Form {...form}>
			<form
				className="flex flexflex flex-col gap-4"
				onSubmit={form.handleSubmit(data => onSubmit?.(data.amount))}
			>
				<FormField
					control={form.control}
					name="amount"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("amount")}</FormLabel>
							<FormControl>
								<Input type="number" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button type="submit">{t("grant")}</Button>
			</form>
		</Form>
	)
}

export function BudgetForm({
	defaultValue,
	onSubmit,
	pending,
}: {
	defaultValue: number
	onSubmit?: (budget: number) => void
	pending?: boolean
}) {
	const t = useTranslations("admin.forms")
	const formSchema = z.object({
		budget: z.coerce
			.number<number>({ error: t("invalidNumber") })
			.min(0, t("budgetNegative")),
	})

	const form = useForm<z.infer<typeof formSchema>>({
		resolver: zodResolver(formSchema),
		defaultValues: { budget: defaultValue },
	})

	return (
		<Form {...form}>
			<form
				className="flex flex-col gap-4"
				onSubmit={form.handleSubmit(data => onSubmit?.(data.budget))}
			>
				<FormField
					control={form.control}
					name="budget"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("monthlyBudget")}</FormLabel>
							<FormControl>
								<Input type="number" step="0.01" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button type="submit" disabled={pending}>
					{t("save")}
				</Button>
			</form>
		</Form>
	)
}

export function RenameForm({
	defaultValue,
	onSubmit,
	pending,
}: {
	defaultValue: string
	onSubmit?: (name: string) => void
	pending?: boolean
}) {
	const t = useTranslations("admin.forms")
	const formSchema = z.object({
		name: z
			.string()
			.trim()
			.min(1, t("nameRequired"))
			.max(40, t("nameTooLong", { max: 40 })),
	})

	const form = useForm<z.infer<typeof formSchema>>({
		resolver: zodResolver(formSchema),
		defaultValues: { name: defaultValue },
	})

	return (
		<Form {...form}>
			<form
				className="flex flex-col gap-4"
				onSubmit={form.handleSubmit(data => onSubmit?.(data.name))}
			>
				<FormField
					control={form.control}
					name="name"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("name")}</FormLabel>
							<FormControl>
								<Input maxLength={40} {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button type="submit" disabled={pending}>
					{t("rename")}
				</Button>
			</form>
		</Form>
	)
}
