"use client"

import { buyStock } from "@/database/stock_transactions"
import { currencyFormatFixedLength } from "@/lib/cash_display_string"
import { playSound } from "@/lib/sounds"
import { sharesFormat } from "@/lib/util"
import PrimitiveDialog, {
	type TDepot,
	type TStock,
	type TTransactionHandler,
} from "./primitive_dialog"

const handleStockPurchase: TTransactionHandler = async (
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
			message: `${sharesFormat.format(shares)} × ${stock.name} für ${currencyFormatFixedLength.format(worth + commission)} gekauft`,
		},
	}
}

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
	return (
		<PrimitiveDialog
			reload
			side="buy"
			title="Kaufen"
			action="Kaufen"
			{...props}
			handleTransaction={handleStockPurchase}
		/>
	)
}
