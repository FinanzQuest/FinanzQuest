"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import { isLocale, type Locale, locales } from "@/i18n/locales"
import { updateLocale } from "./actions"

/**
 * Language dropdown. Strings come from the server (LanguageRow) so it works
 * without a NextIntlClientProvider above it.
 */
export function LanguageSelect({
	locale,
	options,
	label,
	saveFailed,
}: {
	locale: Locale
	options: Record<Locale, string>
	label: string
	saveFailed: string
}) {
	const router = useRouter()
	const [pending, startTransition] = useTransition()

	return (
		<Select
			value={locale}
			disabled={pending}
			onValueChange={value => {
				if (!isLocale(value) || value === locale) return
				startTransition(async () => {
					const res = await updateLocale(value)
					if (res.error) {
						toast(saveFailed, { description: res.error.message })
						return
					}
					router.refresh()
				})
			}}
		>
			<SelectTrigger className="w-36" aria-label={label}>
				<SelectValue>{options[locale]}</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{locales.map(l => (
					<SelectItem key={l} value={l}>
						{options[l]}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	)
}
