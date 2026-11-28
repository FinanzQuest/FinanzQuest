import type { ReactNode } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

/** A titled settings card whose children are SettingsRows. */
export function SettingsCard({
	title,
	children,
	className,
}: {
	title: string
	children: ReactNode
	className?: string
}) {
	return (
		<Card className={className}>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col">{children}</CardContent>
		</Card>
	)
}

/** Label (muted, left), value and an optional action, divided by dashes. */
export function SettingsRow({
	label,
	children,
	action,
}: {
	label: string
	children?: ReactNode
	action?: ReactNode
}) {
	return (
		<div className="flex flex-row items-center gap-4 border-b border-dashed py-3 last:border-b-0">
			<span className="w-28 shrink-0 text-sm text-muted-foreground sm:w-40">
				{label}
			</span>
			<div className={cn("min-w-0 flex-1 text-sm break-words")}>{children}</div>
			{action}
		</div>
	)
}
