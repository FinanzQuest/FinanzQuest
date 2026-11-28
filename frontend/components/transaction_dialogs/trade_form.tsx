import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
	currencyFormat,
	currencyFormatFixedLength,
} from "@/lib/cash_display_string"
import {
	ceilTo,
	floorTo,
	formatDecimalInput,
	parseDecimalInput,
	percentFormat,
	sharesFormat,
} from "@/lib/util"

export type TradeSide = "buy" | "sell"
type Mode = "shares" | "eur"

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
const DEPOT_PERCENTS = [0.1, 0.25, 0.5]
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
	const buy = side === "buy"
	const [mode, setMode] = useState<Mode>("shares")
	const [text, setText] = useState("")

	const heldWorth = held * price
	const maxWorth = buy ? Math.max(0, cash - commission) : heldWorth
	const value = parseDecimalInput(text)
	const valid = Number.isFinite(value) && value > 0
	const worth = valid ? (mode === "shares" ? value * price : value) : 0
	const shares = valid ? (mode === "shares" ? value : value / price) : 0

	let error: string | null = null
	if (text.trim() !== "" && !valid) error = "Keine gültige Zahl"
	else if (valid && buy && worth > maxWorth + EPS)
		error = `Das Guthaben reicht nur für ${currencyFormatFixedLength.format(maxWorth)} zuzüglich Kommission`
	else if (valid && !buy && shares > held * (1 + EPS))
		error = `Du hältst nur ${sharesFormat.format(held)} Anteile`

	// what actually changes hands (a sell never exceeds the position)
	const effWorth = buy ? worth : Math.min(worth, heldWorth)
	const cashAfter = buy
		? cash - effWorth - commission
		: cash + effWorth - commission
	const positionAfter = buy ? heldWorth + effWorth : heldWorth - effWorth
	const depotAfter = depotValue - commission
	const shareAfter =
		depotAfter > 0 ? Math.max(0, positionAfter) / depotAfter : 0

	const setWorth = (w: number) =>
		setText(
			mode === "shares"
				? formatDecimalInput(floorTo(w / price, 6), 6)
				: formatDecimalInput(floorTo(w, 2), 2)
		)

	const switchMode = (next: Mode) => {
		if (next === mode) return
		if (valid) {
			setText(
				next === "eur"
					? formatDecimalInput(value * price, 2)
					: formatDecimalInput(value / price, 6)
			)
		}
		setMode(next)
	}

	const setMax = () => {
		if (buy) return setWorth(maxWorth)
		setText(
			mode === "shares"
				? formatDecimalInput(held, 8)
				: formatDecimalInput(ceilTo(heldWorth, 2), 2)
		)
	}

	const steps = mode === "shares" ? SHARE_STEPS : EUR_STEPS
	const canSubmit = valid && !error

	return (
		<form
			className="flex flex-col gap-5"
			onSubmit={e => {
				e.preventDefault()
				if (!canSubmit) return
				// selling everything: round up to the cent so no dust is left over
				const wholePosition = !buy && shares >= held * (1 - EPS)
				onSubmit?.({
					worth: wholePosition ? ceilTo(heldWorth, 2) : worth,
					shares: buy ? shares : Math.min(shares, held),
				})
			}}
		>
			<div className="grid grid-cols-2 gap-2">
				<Button
					type="button"
					size="sm"
					variant={mode === "shares" ? "secondary" : "outline"}
					onClick={() => switchMode("shares")}
				>
					Anteile
				</Button>
				<Button
					type="button"
					size="sm"
					variant={mode === "eur" ? "secondary" : "outline"}
					onClick={() => switchMode("eur")}
				>
					Betrag in €
				</Button>
			</div>

			<div className="flex flex-col gap-2">
				<Label htmlFor="trade-value">
					{mode === "shares" ? "Anzahl Anteile" : "Betrag in Euro"}
				</Label>
				<Input
					id="trade-value"
					inputMode="decimal"
					autoComplete="off"
					placeholder="0"
					value={text}
					aria-invalid={error != null}
					onChange={e => setText(e.target.value)}
				/>
				{error ? (
					<p className="text-sm text-destructive">{error}</p>
				) : (
					<p className="text-sm text-muted-foreground number tabular-nums">
						{mode === "shares"
							? `≈ ${currencyFormatFixedLength.format(worth)}`
							: `≈ ${sharesFormat.format(shares)} Anteile`}
						{" · Kurs "}
						{currencyFormatFixedLength.format(price)}
					</p>
				)}
			</div>

			<div className="flex flex-wrap gap-2">
				{steps.map(step => (
					<Button
						key={step}
						type="button"
						size="sm"
						variant="outline"
						onClick={() => setText(formatDecimalInput(step, 0))}
					>
						{mode === "shares"
							? `${sharesFormat.format(step)}×`
							: currencyFormat.format(step)}
					</Button>
				))}
				{buy &&
					DEPOT_PERCENTS.map(p => (
						<Button
							key={p}
							type="button"
							size="sm"
							variant="outline"
							onClick={() => setWorth(Math.min(depotValue * p, maxWorth))}
						>
							{percentFormat.format(p)}
						</Button>
					))}
				<Button type="button" size="sm" variant="outline" onClick={setMax}>
					Max
				</Button>
			</div>
			{buy && (
				<p className="-mt-3 text-xs text-muted-foreground">
					Prozentwerte beziehen sich auf den Gesamtwert des Depots.
				</p>
			)}

			<dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 rounded-lg bg-muted p-3 text-sm number tabular-nums">
				<dt className="text-muted-foreground">Kommission</dt>
				<dd>{currencyFormatFixedLength.format(commission)}</dd>
				<dt className="text-muted-foreground">Anteil am Depot danach</dt>
				<dd>{percentFormat.format(shareAfter)}</dd>
				<dt className="text-muted-foreground">Guthaben danach</dt>
				<dd className={cashAfter < 0 ? "text-destructive" : undefined}>
					{currencyFormatFixedLength.format(cashAfter)}
				</dd>
			</dl>

			<Button type="submit" disabled={!canSubmit}>
				{buy ? "Jetzt kaufen" : "Jetzt verkaufen"}
			</Button>
			<p className="-mt-3 text-center text-xs text-muted-foreground">
				Virtuelles Geld, keine echte Transaktion.
			</p>
		</form>
	)
}
