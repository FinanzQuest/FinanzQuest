"use client"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslations } from "next-intl"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import AssetPickerDialog from "@/components/asset_picker_dialog"
import { Button } from "@/components/ui/button"
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { tutorialGateMessageT } from "@/lib/asset_tutorial"
import { useFormatters } from "@/lib/use_formatters"
import { cn } from "@/lib/utils"
import { createClient } from "@/utils/supabase/client"

type Props = {
	/** depot shown on the page (the active one, or a teacher's ?inspect_depot) */
	depotId: number
	limit?: number
	onSuccessAction?: () => void
	className?: string
}

type Translate = ReturnType<typeof useTranslations<"trade.savingsPlan.form">>
type Formatters = ReturnType<typeof useFormatters>

function getFormSchema(t: Translate, f: Formatters, limit?: number) {
	const max = limit || 1000000
	return z.object({
		asset_id: z.int({ error: t("invalidAsset") }).positive(t("invalidAsset")),
		// typed as text so the locale's decimal separator is accepted
		worth: z.string().superRefine((text, ctx) => {
			const value = f.parseDecimalInput(text)
			const message = Number.isNaN(value)
				? t("invalidNumber")
				: value < 0
					? t("negative")
					: value > max
						? t("limitExceeded", { limit: f.numberFormat.format(max) })
						: null
			if (message) ctx.addIssue({ code: "custom", message })
		}),
		frequency: z.enum(["daily", "weekly", "monthly", "annually"], {
			error: t("invalidFrequency"),
		}),
	})
}

export default function NewEntryForm({
	depotId,
	limit,
	onSuccessAction: onSuccess,
	className,
}: Props) {
	const t = useTranslations("trade.savingsPlan")
	const tForm = useTranslations("trade.savingsPlan.form")
	const tFreq = useTranslations("common.frequencies")
	const tTutorial = useTranslations("tutorial")
	const formatters = useFormatters()
	const client = createClient()
	const formSchema = getFormSchema(tForm, formatters, limit)
	const form = useForm<z.infer<typeof formSchema>>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			worth: "0",
			asset_id: undefined,
			frequency: "monthly",
		},
	})
	async function onSubmit(data: z.infer<typeof formSchema>) {
		const { error } = await client.schema("depots").rpc("upsert_savings_plan", {
			p_depot_id: depotId,
			p_asset_id: data.asset_id,
			p_worth: formatters.parseDecimalInput(data.worth),
			p_frequency: data.frequency,
		})

		if (error) {
			toast.error(
				tutorialGateMessageT(error, tTutorial) ??
					tForm("createFailed", { message: error.message })
			)
		} else {
			toast.success(tForm("created"))
			if (onSuccess) {
				onSuccess()
			}
		}
	}

	return (
		<Form {...form}>
			<form
				className={cn("flex flex-col gap-4", className)}
				onSubmit={e => {
					e.preventDefault()
					form.handleSubmit(onSubmit)()
				}}
			>
				<FormField
					control={form.control}
					name="asset_id"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{tForm("assetLabel")}</FormLabel>
							<FormControl>
								<AssetPickerDialog
									value={field.value}
									onValueChange={value => field.onChange(value.id)}
								/>
							</FormControl>
							<FormDescription>{tForm("assetHelp")}</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>{" "}
				<FormField
					control={form.control}
					name="worth"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{tForm("worthLabel")}</FormLabel>
							<FormControl>
								<Input
									inputMode="decimal"
									autoComplete="off"
									placeholder={`${0}-${limit || 1000000}`}
									{...field}
								/>
							</FormControl>
							<FormDescription>{tForm("worthHelp")}</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>
				<FormField
					control={form.control}
					name="frequency"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{tForm("frequencyLabel")}</FormLabel>
							<FormControl>
								<ToggleGroup
									className="w-full flex flex-row justify-start gap-3 "
									value={[field.value]}
									onValueChange={value => {
										// clicking the active item deselects it — keep the period
										if (value[0]) field.onChange(value[0])
									}}
								>
									<ToggleGroupItem value="daily">
										{tFreq("daily")}
									</ToggleGroupItem>
									<ToggleGroupItem value="weekly">
										{tFreq("weekly")}
									</ToggleGroupItem>
									<ToggleGroupItem value="monthly">
										{tFreq("monthly")}
									</ToggleGroupItem>
									<ToggleGroupItem value="annually">
										{tFreq("annually")}
									</ToggleGroupItem>
								</ToggleGroup>
							</FormControl>
							<FormDescription>{tForm("frequencyHelp")}</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>
				<Button type="submit" className="mt-4">
					{tForm("save")}
				</Button>
			</form>
		</Form>
	)
}
