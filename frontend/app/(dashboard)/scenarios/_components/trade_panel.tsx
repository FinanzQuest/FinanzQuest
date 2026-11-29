"use client"

import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { currencyFormatFixedLength } from "@/lib/cash_display_string"
import {
	floorTo,
	formatDecimalInput,
	parseDecimalInput,
	sharesFormat,
} from "@/lib/util"
import type { ScenarioRunState } from "../_lib/scenario_types"
import { tradeScenario } from "../actions"

const PERCENTS = [25, 50, 75, 100]

function parseAmount(text: string): number | null {
	const n = parseDecimalInput(text)
	return Number.isFinite(n) && n > 0 ? n : null
}

export function TradePanel({
	run,
	onTraded,
}: {
	run: ScenarioRunState
	onTraded: () => void
}) {
	const [side, setSide] = useState<"buy" | "sell">("buy")
	const [text, setText] = useState("")
	// "all" sends NULL so rounding never leaves dust behind
	const [all, setAll] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [pending, startTransition] = useTransition()

	const cash = Number(run.virtual_cash)
	const units = Number(run.units)
	const close = Number(run.close)
	const atEnd = run.day_index >= run.last_day_index
	const amount = parseAmount(text)

	const setPercent = (pct: number) => {
		setError(null)
		setAll(pct === 100)
		const base = side === "buy" ? cash : units
		const v = (base * pct) / 100
		setText(
			side === "buy"
				? formatDecimalInput(floorTo(v, 2), 2)
				: formatDecimalInput(floorTo(v, 6), 6)
		)
	}

	const submit = () =>
		startTransition(async () => {
			const { error } = await tradeScenario({
				runId: run.id,
				side,
				amount: all ? null : amount,
				units: all ? null : amount,
			})
			if (error) {
				setError(error)
				return
			}
			setError(null)
			setText("")
			setAll(false)
			onTraded()
		})

	return (
		<Card>
			<CardHeader>
				<CardTitle>Handeln (virtuell)</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<dl className="grid grid-cols-3 gap-2 text-sm">
					<Stat
						label="Guthaben"
						value={currencyFormatFixedLength.format(cash)}
					/>
					<Stat label="Anteile" value={sharesFormat.format(units)} />
					<Stat
						label="Wert"
						value={currencyFormatFixedLength.format(units * close)}
					/>
				</dl>
				<Tabs
					value={side}
					onValueChange={v => {
						setSide(v === "sell" ? "sell" : "buy")
						setText("")
						setAll(false)
						setError(null)
					}}
				>
					<TabsList className="w-full">
						<TabsTrigger value="buy">Kaufen</TabsTrigger>
						<TabsTrigger value="sell">Verkaufen</TabsTrigger>
					</TabsList>
				</Tabs>
				<div className="flex flex-col gap-2">
					<label htmlFor="trade-amount" className="text-sm font-medium">
						{side === "buy" ? "Betrag in €" : "Anteile"}
					</label>
					<Input
						id="trade-amount"
						inputMode="decimal"
						autoComplete="off"
						value={text}
						placeholder={side === "buy" ? "z. B. 500" : "z. B. 1,5"}
						onChange={e => {
							setText(e.target.value)
							setAll(false)
							setError(null)
						}}
					/>
					<div className="flex gap-2">
						{PERCENTS.map(pct => (
							<Button
								key={pct}
								type="button"
								variant="outline"
								size="sm"
								className="flex-1"
								onClick={() => setPercent(pct)}
							>
								{pct} %
							</Button>
						))}
					</div>
				</div>
				<Button
					onClick={submit}
					disabled={pending || atEnd || (!all && amount === null)}
					variant={side === "buy" ? "default" : "destructive"}
				>
					{side === "buy" ? "Kaufen" : "Verkaufen"}
				</Button>
				{error && (
					<p role="alert" className="text-sm text-destructive">
						{error}
					</p>
				)}
				<p className="text-xs text-muted-foreground">
					Ausführung zum Schlusskurs des aktuellen Tages (
					{currencyFormatFixedLength.format(close)}). Teilanteile sind erlaubt.
				</p>
			</CardContent>
		</Card>
	)
}

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<div>
			<dt className="text-xs text-muted-foreground">{label}</dt>
			<dd className="font-medium tabular-nums">{value}</dd>
		</div>
	)
}
