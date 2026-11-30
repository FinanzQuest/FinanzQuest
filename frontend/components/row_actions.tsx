import type { LucideIcon } from "lucide-react"
import { MoreVertical } from "lucide-react"
import Link from "next/link"
import { Fragment } from "react"
import { Button } from "@/components/ui/button"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export interface RowActionItem {
	label: string
	icon?: LucideIcon
	onSelect?: () => void
	/** renders the item as a next/link */
	href?: string
	destructive?: boolean
	disabled?: boolean
	separatorBefore?: boolean
	hidden?: boolean
}

/**
 * Ghost icon button with a dropdown of per-row actions. Items with `href`
 * navigate via next/link, others call `onSelect`. `label` is the accessible
 * name of the trigger.
 */
export function RowActions({
	items,
	label = "Aktionen",
}: {
	items: RowActionItem[]
	label?: string
}) {
	const visible = items.filter(i => !i.hidden)
	if (visible.length === 0) return null

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button variant="ghost" size="icon" aria-label={label}>
						<MoreVertical className="size-4" />
						<span className="sr-only">{label}</span>
					</Button>
				}
			/>
			<DropdownMenuContent align="end">
				{visible.map((item, idx) => {
					const Icon = item.icon
					const content = (
						<>
							{Icon ? <Icon /> : null}
							{item.label}
						</>
					)
					return (
						<Fragment key={item.label}>
							{item.separatorBefore && idx > 0 ? (
								<DropdownMenuSeparator />
							) : null}
							<DropdownMenuItem
								variant={item.destructive ? "destructive" : "default"}
								disabled={item.disabled}
								onClick={item.onSelect}
								render={
									item.href && !item.disabled ? (
										<Link href={item.href} />
									) : undefined
								}
							>
								{content}
							</DropdownMenuItem>
						</Fragment>
					)
				})}
			</DropdownMenuContent>
		</DropdownMenu>
	)
}
