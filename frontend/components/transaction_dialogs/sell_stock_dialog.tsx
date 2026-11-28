"use client"

import { sellStock } from "@/database/stock_transactions"
import { currencyFormatFixedLength } from "@/lib/cash_display_string"
import { playSound } from "@/lib/sounds"
import { sharesFormat } from "@/lib/util"
import PrimitiveDialog, {
	type TDepot,
	type TStock,
	type TTransactionHandler,
} from "./primitive_dialog"

const handleStockSale: TTransactionHandler = async (
	stock,
	worth,
	commission,
	depot,
	shares
) => {
	const { error } = await sellStock(stock.id, depot.id, worth)
	if (error) {
		return { error: error, success: null }
	}

	playSound("sell")
	return {
		error: null,
		success: {
			message: `${sharesFormat.format(shares)} × ${stock.name} für ${currencyFormatFixedLength.format(worth - commission)} verkauft`,
		},
	}
}

export default function SellStockDialog(props: {
	stock: TStock
	depot: TDepot
	commission: number
	limit: number
	depotValue: number
	held: number
	triggerSize?: "xs" | "sm" | "default" | "lg"
	triggerClassName?: string
}) {
	return (
		<PrimitiveDialog
			title="Verkaufen"
			action="Verkaufen"
			reload
			side="sell"
			triggerVariant="outline"
			{...props}
			handleTransaction={handleStockSale}
		/>
	)
}
