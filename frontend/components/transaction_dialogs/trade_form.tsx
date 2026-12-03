import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Locale } from "@/i18n/locales"
import { getCurrencyFormats } from "@/lib/cash_display_string"
import { useFormatters } from "@/lib/use_formatters"
import { ceilTo, floorTo } from "@/lib/util"

export type TradeSide = "buy" | "sell"
type Mode = "shares" | "eur" | "percent"

export interface onSubmitValues {
	/** money value of the trade, as sent to buy_asset / sell_asset */
	worth: number
	shares: number
}

interface formProps {
	side: TradeSide
	onSubmit?: (values: onSubmitValues) => void
	price: number
	cash: number
	commission: number
	/** cash + market value of all positions */
	depotValue: number
	/** shares of this asset currently held */
	held: number
}

const SHARE_STEPS = [1, 10, 100]
const EUR_STEPS = [100, 1000, 10000]
/** quick-pick fractions of the percent base (depot on buy, position on sell) */
const PERCENTS = [0.2, 0.3, 0.5, 0.7, 0.8]
const EPS = 1e-9

export default function TradeForm({
	side,
	onSubmit,
	price,
	cash,
	commission,
	depotValue,
	held,
}: formProps) {
	const t = useTranslations("trade.form")
	const { formatDecimalInput, parseDecimalInput, percentFormat, sharesFormat } =
		useFormatters()
	const { currencyFormat, currencyFormatFixedLength } = getCurrencyFormats(
		useLocale() as Locale
	)
	const buy = side === "buy"
	const [mode, setMode] = useState<Mode>("shares")
	const [text, setText] = useState("")
	// "Max" on a sell: the whole position, exactly (no rounding dust)
	const [sellAll, setSellAll] = useState(false)
	const enter = (next: string) => {
		setText(next)
		setSellAll(false)
	}

	const heldWorth = held * price
	const maxWorth = buy ? Math.max(0, cash - commission) : heldWorth
	// percent mode: share of the depot when buying, of the position when selling
	const percentBase = buy ? depotValue : heldWorth
	const percentLabel = buy ? t("percentBuy") : t("percentSell")
	const value = parseDecimalInput(text)
	const valid = Number.isFinite(value) && value > 0
	const wholePosition = !buy && sellAll
	const worth = wholePosition
		? heldWorth
		: !valid
			? 0
			: mode === "shares"
				? value * price
				: mode === "eur"
					? value
					: (value / 100) * percentBase
	const shares = wholePosition
		? held
		: !valid
			? 0
			: mode === "shares"
				? value
				: worth / price

	let error: string | null = null
	if (text.trim() !== "" && !valid && !wholePosition) error = t("invalidNumber")
	else if (valid && buy && worth > maxWorth + EPS)
		error = t("insufficientCash", {
			amount: currencyFormatFixedLength.format(maxWorth),
		})
	else if (valid && !buy && shares > held * (1 + EPS))
		error = t("insufficientShares", { shares: sharesFormat.format(held) })

	// what actually changes hands (a sell never exceeds the position)
	const effWorth = buy ? worth : Math.min(worth, heldWorth)
	const cashAfter = buy
		? cash - effWorth - commission
		: cash + effWorth - commission
	const positionAfter = buy ? heldWorth + effWorth : heldWorth - effWorth
	const depotAfter = depotValue - commission
	const shareAfter =
		depotAfter > 0 ? Math.max(0, positionAfter) / depotAfter : 0

	/** the worth `w` as input text in mode `m` */
	const worthText = (w: number, m: Mode) =>
		m === "shares"
			? formatDecimalInput(floorTo(w / price, 6), 6)
			: m === "eur"
				? formatDecimalInput(floorTo(w, 2), 2)
				: percentBase > 0
					? formatDecimalInput(floorTo((w / percentBase) * 100, 2), 2)
					: ""

	const switchMode = (next: Mode) => {
		if (next === mode) return
		// keeps sellAll: still the whole position, whatever the display rounds to
		if (valid || wholePosition) setText(worthText(worth, next))
		setMode(next)
	}

	const setMax = () => {
		setText(worthText(maxWorth, mode))
		setSellAll(!buy)
	}

	const steps = mode === "shares" ? SHARE_STEPS : EUR_STEPS
	// a tiny position can display as "0" yet still be sold whole
	const canSubmit = (valid || wholePosition) && !error

	return (
		<form
			className="flex flex-col gap-5"
			onSubmit={e => {
				e.preventDefault()
				if (!canSubmit) return
				// selling everything: round up to the cent so no dust is left over
				const sellsAll = !buy && shares >= held * (1 - EPS)
				onSubmit?.({
					worth: sellsAll ? ceilTo(heldWorth, 2) : worth,
					shares: buy ? shares : Math.min(shares, held),
				})
			}}
		>
			<div className="flex flex-wrap gap-2 [&>*]:flex-auto">
				<Button
					type="button"
					size="sm"
					variant={mode === "shares" ? "secondary" : "outline"}
					onClick={() => switchMode("shares")}
				>
					{t("modeShares")}
				</Button>
				<Button
					type="button"
					size="sm"
					variant={mode === "eur" ? "secondary" : "outline"}
					onClick={() => switchMode("eur")}
				>
					{t("modeAmount")}
				</Button>
				<Button
					type="button"
					size="sm"
					variant={mode === "percent" ? "secondary" : "outline"}
					onClick={() => switchMode("percent")}
				>
					{percentLabel}
				</Button>
			</div>

			<div className="flex flex-col gap-2">
				<Label htmlFor="trade-value">
					{mode === "shares"
						? t("labelShares")
						: mode === "eur"
							? t("labelAmount")
							: buy
								? t("labelPercentBuy")
								: t("labelPercentSell")}
				</Label>
				<Input
					id="trade-value"
					inputMode="decimal"
					autoComplete="off"
					placeholder="0"
					value={text}
					aria-invalid={error != null}
					onChange={e => enter(e.target.value)}
				/>
				{error ? (
					<p className="text-sm text-destructive">{error}</p>
				) : (
					<p className="text-sm text-muted-foreground number tabular-nums">
						{mode === "shares"
							? t("hintShares", {
									amount: currencyFormatFixedLength.format(worth),
									price: currencyFormatFixedLength.format(price),
								})
							: mode === "eur"
								? t("hintAmount", {
										shares: sharesFormat.format(shares),
										price: currencyFormatFixedLength.format(price),
									})
								: t("hintPercent", {
										amount: currencyFormatFixedLength.format(worth),
										shares: sharesFormat.format(shares),
										price: currencyFormatFixedLength.format(price),
									})}
					</p>
				)}
			</div>

			{mode === "percent" ? (
				<div className="flex flex-col gap-2">
					<div className="flex flex-wrap gap-2">
						{PERCENTS.map(p => (
							<Button
								key={p}
								type="button"
								size="sm"
								variant="outline"
								disabled={percentBase * p > maxWorth + EPS}
								onClick={() => enter(worthText(percentBase * p, mode))}
							>
								{percentFormat.format(p)}
							</Button>
						))}
						<Button
							type="button"
							size="sm"
							variant="outline"
							disabled={maxWorth <= 0}
							onClick={setMax}
						>
							{t("max")}
						</Button>
					</div>
					<p className="text-xs text-muted-foreground">
						{buy ? t("percentNoteBuy") : t("percentNoteSell")}
					</p>
				</div>
			) : (
				<div className="flex flex-wrap gap-2">
					{steps.map(step => (
						<Button
							key={step}
							type="button"
							size="sm"
							variant="outline"
							onClick={() => enter(formatDecimalInput(step, 0))}
						>
							{mode === "shares"
								? t("sharesStep", { shares: sharesFormat.format(step) })
								: currencyFormat.format(step)}
						</Button>
					))}
					<Button
						type="button"
						size="sm"
						variant="outline"
						disabled={maxWorth <= 0}
						onClick={setMax}
					>
						{t("max")}
					</Button>
				</div>
			)}

			<dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 rounded-lg bg-muted p-3 text-sm number tabular-nums">
				<dt className="text-muted-foreground">{t("commission")}</dt>
				<dd>{currencyFormatFixedLength.format(commission)}</dd>
				<dt className="text-muted-foreground">{t("shareAfter")}</dt>
				<dd>{percentFormat.format(shareAfter)}</dd>
				<dt className="text-muted-foreground">{t("cashAfter")}</dt>
				<dd className={cashAfter < 0 ? "text-destructive" : undefined}>
					{currencyFormatFixedLength.format(cashAfter)}
				</dd>
			</dl>

			<Button type="submit" disabled={!canSubmit}>
				{buy ? t("submitBuy") : t("submitSell")}
			</Button>
			<p className="-mt-3 text-center text-xs text-muted-foreground">
				{t("virtualNote")}
			</p>
		</form>
	)
}
