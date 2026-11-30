"use client"

import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import type { RuleKind } from "../../../scenarios/_lib/scenario_types"
import { RULE_KINDS } from "../_lib/admin_constants"

/** Form state; percent values as typed by the admin. */
export interface RuleDraft {
	id?: number
	kind: RuleKind
	from_date: string
	to_date: string
	/** percent (exposure_band: lower bound, net_buy: min net buy) */
	min: string
	/** percent (exposure_band: upper bound) */
	max: string
	weight: string
	feedback_ok: string
	feedback_fail: string
}

export function emptyRule(from: string, to: string): RuleDraft {
	return {
		kind: "exposure_band",
		from_date: from,
		to_date: to,
		min: "0",
		max: "100",
		weight: "1",
		feedback_ok: "",
		feedback_fail: "",
	}
}

/**
 * Rules of a scenario. `locked`: the scenario left draft, so only the
 * feedback texts may change (DB guard).
 */
export function RulesEditor({
	rules,
	onChange,
	locked,
	defaultFrom,
	defaultTo,
}: {
	rules: RuleDraft[]
	onChange: (rules: RuleDraft[]) => void
	locked: boolean
	defaultFrom: string
	defaultTo: string
}) {
	const patch = (i: number, p: Partial<RuleDraft>) =>
		onChange(rules.map((r, j) => (j === i ? { ...r, ...p } : r)))

	return (
		<div className="flex flex-col gap-3">
			{rules.length === 0 && (
				<p className="text-sm text-muted-foreground">Keine Regeln.</p>
			)}
			{rules.map((r, i) => {
				const kind = RULE_KINDS.find(k => k.value === r.kind)
				return (
					<Card key={r.id ?? `new-${i}`}>
						<CardContent className="flex flex-col gap-3">
							<div className="grid gap-3 sm:grid-cols-3">
								<Field>
									<FieldLabel>Art</FieldLabel>
									<NativeSelect
										value={r.kind}
										disabled={locked}
										onChange={e =>
											patch(i, { kind: e.target.value as RuleKind })
										}
									>
										{RULE_KINDS.map(k => (
											<NativeSelectOption key={k.value} value={k.value}>
												{k.label}
											</NativeSelectOption>
										))}
									</NativeSelect>
									<FieldDescription>{kind?.hint}</FieldDescription>
								</Field>
								<Field>
									<FieldLabel>Von</FieldLabel>
									<Input
										type="date"
										value={r.from_date}
										disabled={locked}
										onChange={e => patch(i, { from_date: e.target.value })}
									/>
								</Field>
								<Field>
									<FieldLabel>Bis</FieldLabel>
									<Input
										type="date"
										value={r.to_date}
										disabled={locked}
										onChange={e => patch(i, { to_date: e.target.value })}
									/>
								</Field>
							</div>
							<div className="grid gap-3 sm:grid-cols-3">
								{r.kind !== "no_sell" && (
									<Field>
										<FieldLabel>
											{r.kind === "exposure_band"
												? "Quote ab (%)"
												: "Mindestens (%)"}
										</FieldLabel>
										<Input
											type="number"
											step="any"
											value={r.min}
											disabled={locked}
											onChange={e => patch(i, { min: e.target.value })}
										/>
									</Field>
								)}
								{r.kind === "exposure_band" && (
									<Field>
										<FieldLabel>Quote bis (%)</FieldLabel>
										<Input
											type="number"
											step="any"
											value={r.max}
											disabled={locked}
											onChange={e => patch(i, { max: e.target.value })}
										/>
									</Field>
								)}
								<Field>
									<FieldLabel>Gewicht</FieldLabel>
									<Input
										type="number"
										step="any"
										min="0"
										value={r.weight}
										disabled={locked}
										onChange={e => patch(i, { weight: e.target.value })}
									/>
								</Field>
							</div>
							<div className="grid gap-3 sm:grid-cols-2">
								<Field>
									<FieldLabel>Feedback bei Erfolg</FieldLabel>
									<Textarea
										value={r.feedback_ok}
										onChange={e => patch(i, { feedback_ok: e.target.value })}
									/>
								</Field>
								<Field>
									<FieldLabel>Feedback bei Verfehlen</FieldLabel>
									<Textarea
										value={r.feedback_fail}
										onChange={e => patch(i, { feedback_fail: e.target.value })}
									/>
								</Field>
							</div>
							{!locked && (
								<Button
									type="button"
									variant="ghost"
									size="icon"
									className="self-end"
									aria-label="Regel entfernen"
									onClick={() => onChange(rules.filter((_, j) => j !== i))}
								>
									<Trash2 className="size-4" />
								</Button>
							)}
						</CardContent>
					</Card>
				)
			})}
			{!locked && (
				<Button
					type="button"
					variant="outline"
					className="w-fit"
					onClick={() =>
						onChange([...rules, emptyRule(defaultFrom, defaultTo)])
					}
				>
					Regel hinzufügen
				</Button>
			)}
		</div>
	)
}
