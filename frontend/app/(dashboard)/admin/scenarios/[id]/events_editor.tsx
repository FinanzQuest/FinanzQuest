"use client"

import { ChevronDown, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export interface EventDraft {
	event_date: string
	title: string
	body: string
	/** optional English translation */
	title_en: string
	body_en: string
	source_url: string
	kind: string
}

const EVENT_KINDS = ["news", "macro", "company"] as const

/** Collapsed block for the optional English texts of a form section. */
export function EnglishSection({ children }: { children: ReactNode }) {
	const t = useTranslations("scenarios.admin.form")
	return (
		<Collapsible className="rounded-md border border-dashed p-2">
			<CollapsibleTrigger
				render={<Button type="button" variant="ghost" size="sm" />}
			>
				<ChevronDown className="size-4" />
				{t("english")}
			</CollapsibleTrigger>
			<CollapsibleContent className="flex flex-col gap-3 pt-2">
				<p className="text-xs text-muted-foreground">{t("englishHint")}</p>
				{children}
			</CollapsibleContent>
		</Collapsible>
	)
}

export function EventsEditor({
	events,
	onChange,
	defaultDate,
}: {
	events: EventDraft[]
	onChange: (events: EventDraft[]) => void
	defaultDate: string
}) {
	const t = useTranslations("scenarios.admin.events")
	const patch = (i: number, p: Partial<EventDraft>) =>
		onChange(events.map((e, j) => (j === i ? { ...e, ...p } : e)))

	return (
		<div className="flex flex-col gap-3">
			{events.length === 0 && (
				<p className="text-sm text-muted-foreground">{t("none")}</p>
			)}
			{events.map((e, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: rows have no stable id and are edited in place
				<Card key={i}>
					<CardContent className="flex flex-col gap-3">
						<div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
							<Field>
								<FieldLabel>{t("date")}</FieldLabel>
								<Input
									type="date"
									value={e.event_date}
									onChange={ev => patch(i, { event_date: ev.target.value })}
								/>
							</Field>
							<Field>
								<FieldLabel>{t("title")}</FieldLabel>
								<Input
									value={e.title}
									onChange={ev => patch(i, { title: ev.target.value })}
								/>
							</Field>
						</div>
						<Field>
							<FieldLabel>{t("kind")}</FieldLabel>
							<select
								className="h-9 w-fit rounded-md border bg-transparent px-3 text-sm"
								value={e.kind}
								onChange={ev => patch(i, { kind: ev.target.value })}
							>
								{EVENT_KINDS.map(k => (
									<option key={k} value={k}>
										{t(`kinds.${k}`)}
									</option>
								))}
							</select>
						</Field>
						<Field>
							<FieldLabel>{t("text")}</FieldLabel>
							<Textarea
								value={e.body}
								onChange={ev => patch(i, { body: ev.target.value })}
							/>
						</Field>
						<EnglishSection>
							<Field>
								<FieldLabel>{t("title")}</FieldLabel>
								<Input
									value={e.title_en}
									onChange={ev => patch(i, { title_en: ev.target.value })}
								/>
							</Field>
							<Field>
								<FieldLabel>{t("text")}</FieldLabel>
								<Textarea
									value={e.body_en}
									onChange={ev => patch(i, { body_en: ev.target.value })}
								/>
							</Field>
						</EnglishSection>
						<Field>
							<FieldLabel>{t("source")}</FieldLabel>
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
							aria-label={t("remove")}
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
							title_en: "",
							body_en: "",
							source_url: "",
							kind: "news",
						},
					])
				}
			>
				{t("add")}
			</Button>
		</div>
	)
}
