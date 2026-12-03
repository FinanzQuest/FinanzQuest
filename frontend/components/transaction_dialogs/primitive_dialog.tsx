import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import React from "react"
import { toast } from "sonner"
import { tutorialGateMessageT } from "@/lib/asset_tutorial"
import { Button } from "../ui/button"
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "../ui/dialog"
import TradeForm, { type onSubmitValues, type TradeSide } from "./trade_form"

interface props extends React.ComponentPropsWithoutRef<"div"> {
	stock: TStock
	depot: TDepot
	handleTransaction: TTransactionHandler
	description?: string
	title?: string
	action?: string
	reload?: boolean
	side: TradeSide
	limit: number
	/** cash + market value of all positions */
	depotValue: number
	/** shares of this asset currently held */
	held: number
	commission: number
	triggerVariant?: "default" | "secondary" | "outline"
	triggerSize?: "xs" | "sm" | "default" | "lg"
	triggerClassName?: string
}

export type TStock = {
	name: string
	id: number
	price: number
}

export type TDepot = {
	id: number
	monetaryAssets: number
}
export type TTransactionHandler = (
	stock: TStock,
	worth: number,
	commission: number,
	depot: TDepot,
	shares: number
) => Promise<{ error: Error | null; success: { message: string } | null }>

export default function PrimitiveDialog({
	stock,
	depot,
	handleTransaction,
	reload,
	limit,
	description,
	title,
	action,
	commission,
	side,
	depotValue,
	held,
	triggerVariant,
	triggerSize,
	triggerClassName,
}: props) {
	const t = useTranslations("trade.dialog")
	const tTutorial = useTranslations("tutorial")
	const router = useRouter()
	const [isOpen, setOpen] = React.useState(false)
	const handleSubmit = async ({ worth, shares }: onSubmitValues) => {
		const { error, success } = await handleTransaction(
			stock,
			worth,
			commission,
			depot,
			shares
		)

		if (error) {
			const gate = tutorialGateMessageT(error, tTutorial)
			toast.error(gate ? t("gateTitle") : t("failed"), {
				description: gate ?? error?.message,
				action: gate
					? { label: t("gateAction"), onClick: () => router.push("/tutorial") }
					: undefined,
			})
			return
		}

		toast(t("succeeded"), {
			description: success?.message,
		})
		setOpen(false)
		if (reload) {
			router.refresh()
		}
	}

	return (
		<Dialog onOpenChange={open => setOpen(open)} open={isOpen}>
			<DialogTrigger
				render={
					<Button
						variant={triggerVariant}
						size={triggerSize}
						className={triggerClassName}
						disabled={limit === 0}
						onClick={() => {
							setOpen(true)
						}}
					>
						{action}
					</Button>
				}
			/>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
					<DialogClose />
				</DialogHeader>
				<TradeForm
					side={side}
					onSubmit={handleSubmit}
					price={stock.price}
					cash={depot.monetaryAssets}
					commission={commission}
					depotValue={depotValue}
					held={held}
				/>
			</DialogContent>
		</Dialog>
	)
}
