import { zodResolver } from "@hookform/resolvers/zod"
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
	const formSchema = z.object({
		amount: z.coerce
			.number<number>({ error: "Bitte gib eine gültige Zahl ein" })
			.min(1),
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
							<FormLabel>Betrag</FormLabel>
							<FormControl>
								<Input type="number" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button type="submit">Erteilen</Button>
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
	const formSchema = z.object({
		budget: z.coerce
			.number<number>({ error: "Bitte gib eine gültige Zahl ein" })
			.min(0, "Das Budget darf nicht negativ sein"),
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
							<FormLabel>Monatliches Budget</FormLabel>
							<FormControl>
								<Input type="number" step="0.01" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button type="submit" disabled={pending}>
					Speichern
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
	const formSchema = z.object({
		name: z
			.string()
			.trim()
			.min(1, "Bitte gib einen Namen ein")
			.max(40, "Höchstens 40 Zeichen"),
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
							<FormLabel>Name</FormLabel>
							<FormControl>
								<Input maxLength={40} {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button type="submit" disabled={pending}>
					Umbenennen
				</Button>
			</form>
		</Form>
	)
}
