"use client"

import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export interface EventDraft {
	event_date: string
	title: string
	body: string
	source_url: string
	kind: string
}

const EVENT_KINDS = [
	{ value: "news", label: "Nachricht" },
	{ value: "macro", label: "Makro" },
	{ value: "company", label: "Unternehmen" },
]

export function EventsEditor({
	events,
	onChange,
	defaultDate,
}: {
	events: EventDraft[]
	onChange: (events: EventDraft[]) => void
	defaultDate: string
}) {
	const patch = (i: number, p: Partial<EventDraft>) =>
		onChange(events.map((e, j) => (j === i ? { ...e, ...p } : e)))

	return (
		<div className="flex flex-col gap-3">
			{events.length === 0 && (
				<p className="text-sm text-muted-foreground">Keine Ereignisse.</p>
			)}
			{events.map((e, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: rows have no stable id and are edited in place
				<Card key={i}>
					<CardContent className="flex flex-col gap-3">
						<div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
							<Field>
								<FieldLabel>Datum</FieldLabel>
								<Input
									type="date"
									value={e.event_date}
									onChange={ev => patch(i, { event_date: ev.target.value })}
								/>
							</Field>
							<Field>
								<FieldLabel>Titel</FieldLabel>
								<Input
									value={e.title}
									onChange={ev => patch(i, { title: ev.target.value })}
								/>
							</Field>
						</div>
						<Field>
							<FieldLabel>Art</FieldLabel>
							<select
								className="h-9 w-fit rounded-md border bg-transparent px-3 text-sm"
								value={e.kind}
								onChange={ev => patch(i, { kind: ev.target.value })}
							>
								{EVENT_KINDS.map(k => (
									<option key={k.value} value={k.value}>
										{k.label}
									</option>
								))}
							</select>
						</Field>
						<Field>
							<FieldLabel>Text</FieldLabel>
							<Textarea
								value={e.body}
								onChange={ev => patch(i, { body: ev.target.value })}
							/>
						</Field>
						<Field>
							<FieldLabel>Quelle (URL)</FieldLabel>
							<Input
								type="url"
								value={e.source_url}
								onChange={ev => patch(i, { source_url: ev.target.value })}
							/>
						</Field>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="self-end"
							aria-label="Ereignis entfernen"
							onClick={() => onChange(events.filter((_, j) => j !== i))}
						>
							<Trash2 className="size-4" />
						</Button>
					</CardContent>
				</Card>
			))}
			<Button
				type="button"
				variant="outline"
				className="w-fit"
				onClick={() =>
					onChange([
						...events,
						{
							event_date: defaultDate,
							title: "",
							body: "",
							source_url: "",
							kind: "news",
						},
					])
				}
			>
				Ereignis hinzufügen
			</Button>
		</div>
	)
}
