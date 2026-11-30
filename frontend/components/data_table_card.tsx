import type { ReactNode } from "react"
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export interface DataTableCardProps {
	title: ReactNode
	description?: ReactNode
	search?: {
		value: string
		onChange: (value: string) => void
		placeholder?: string
		label?: string
	}
	/** primary action (e.g. a button), shown right of the header */
	action?: ReactNode
	/** filter row below the search */
	toolbar?: ReactNode
	isEmpty: boolean
	/** empty-state text, shown instead of the table */
	empty: ReactNode
	/** e.g. pagination */
	footer?: ReactNode
	/** a shadcn `<Table>` (plain or tanstack-driven); not rendered when empty */
	children: ReactNode
	/**
	 * dialogs and other overlays; always rendered, also in the empty state.
	 * Put dialogs here, never in `children`, or they unmount (and lose their
	 * state) when the table becomes empty.
	 */
	overlays?: ReactNode
}

/**
 * Card shell for data tables: header with title, optional description and
 * action, search input, filter toolbar, empty state and footer. The table
 * itself is passed as children, so it works for plain and tanstack tables.
 * Dialogs go in `overlays` (always mounted).
 */
export function DataTableCard({
	title,
	description,
	search,
	action,
	toolbar,
	isEmpty,
	empty,
	footer,
	children,
	overlays,
}: DataTableCardProps) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				{description ? <CardDescription>{description}</CardDescription> : null}
				{action ? <CardAction>{action}</CardAction> : null}
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				{search || toolbar ? (
					<div className="flex flex-wrap items-center gap-2">
						{search ? (
							<Input
								value={search.value}
								onChange={e => search.onChange(e.target.value)}
								placeholder={search.placeholder ?? "Suchen"}
								aria-label={search.label ?? "Suchen"}
								className="sm:max-w-xs"
							/>
						) : null}
						{toolbar}
					</div>
				) : null}
				{isEmpty ? (
					<p className="py-8 text-center text-muted-foreground">{empty}</p>
				) : (
					children
				)}
				{footer}
				{overlays}
			</CardContent>
		</Card>
	)
}
