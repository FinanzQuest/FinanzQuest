"use client"

import { useLocale, useTranslations } from "next-intl"
import { buyStock } from "@/database/stock_transactions"
import type { Locale } from "@/i18n/locales"
import { getCurrencyFormats } from "@/lib/cash_display_string"
import { playSound } from "@/lib/sounds"
import { useFormatters } from "@/lib/use_formatters"
import PrimitiveDialog, {
	type TDepot,
	type TStock,
	type TTransactionHandler,
} from "./primitive_dialog"

export default function BuyStockDialog(props: {
	stock: TStock
	depot: TDepot
	commission: number
	limit: number
	depotValue: number
	held: number
	triggerSize?: "xs" | "sm" | "default" | "lg"
	triggerClassName?: string
}) {
	const t = useTranslations("trade.dialog.buy")
	const { sharesFormat } = useFormatters()
	const { currencyFormatFixedLength } = getCurrencyFormats(
		useLocale() as Locale
	)
	const handleTransaction: TTransactionHandler = async (
		stock,
		worth,
		commission,
		depot,
		shares
	) => {
		const { error } = await buyStock(stock.id, depot.id, worth)
		if (error) {
			console.error("Error buying stock:", error)
			return { error: error, success: null }
		}

		playSound("buy")
		return {
			error: null,
			success: {
				message: t("success", {
					shares: sharesFormat.format(shares),
					name: stock.name,
					amount: currencyFormatFixedLength.format(worth + commission),
				}),
			},
		}
	}
	return (
		<PrimitiveDialog
			reload
			side="buy"
			title={t("title")}
			action={t("action")}
			{...props}
			handleTransaction={handleTransaction}
		/>
	)
}
