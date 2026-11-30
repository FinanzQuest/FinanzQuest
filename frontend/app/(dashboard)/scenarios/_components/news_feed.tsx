"use client"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { dayFormat } from "@/lib/util"
import { cn } from "@/lib/utils"
import type { ScenarioDay, ScenarioEvent } from "../_lib/scenario_types"
import { eventDayIndex } from "./replay_chart"

/**
 * News of the revealed days, newest first. The news of the current day is
 * highlighted (and fades in when it arrives, as the key changes with the item).
 */
export function NewsFeed({
	events,
	days,
	className,
}: {
	events: ScenarioEvent[]
	days: ScenarioDay[]
	className?: string
}) {
	const today = days.at(-1)?.day_index
	const sorted = [...events].sort(
		(a, b) => b.event_date.localeCompare(a.event_date) || b.id - a.id
	)
	return (
		<Card className={className}>
			<CardContent className="flex min-h-0 flex-col gap-3">
				<h2 className="font-semibold">Nachrichten</h2>
				{sorted.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						Noch keine Nachrichten. Sie erscheinen, sobald sie passieren.
					</p>
				) : (
					<ul className="flex min-h-0 flex-col gap-2 overflow-y-auto">
						{sorted.map(ev => {
							const isToday =
								today !== undefined && eventDayIndex(days, ev) === today
							return (
								<li
									key={ev.id}
									className={cn(
										"animate-[fq-fade-up_200ms_ease-out_both] motion-reduce:animate-none rounded-md border p-3 text-sm transition-colors",
										isToday
											? "border-primary/50 bg-primary/5"
											: "border-transparent text-muted-foreground"
									)}
								>
									<div className="mb-1 flex items-center gap-2 text-xs">
										<span>{dayFormat.format(new Date(ev.event_date))}</span>
										{isToday && <Badge>Heute</Badge>}
									</div>
									<div
										className={cn(
											"font-medium",
											isToday ? "text-foreground" : "text-muted-foreground"
										)}
									>
										{ev.title}
									</div>
									{ev.body && <p className="mt-1">{ev.body}</p>}
								</li>
							)
						})}
					</ul>
				)}
			</CardContent>
		</Card>
	)
}
