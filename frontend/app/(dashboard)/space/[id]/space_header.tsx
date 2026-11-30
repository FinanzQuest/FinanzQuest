"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ManagedSpace } from "@/lib/space_types"

const TABS = [
	{ value: "", label: "Übersicht" },
	{ value: "/learning", label: "Lernen" },
	{ value: "/settings", label: "Einstellungen" },
]

export function SpaceHeader({
	space,
	spaces,
}: {
	space: ManagedSpace
	spaces: ManagedSpace[]
}) {
	const pathname = usePathname()
	const router = useRouter()
	const base = `/space/${space.id}`
	const active = TABS.find(t => t.value && pathname.startsWith(base + t.value))
	// the current space also shows up for platform admins without an admin row
	const options = spaces.some(s => s.id === space.id)
		? spaces
		: [space, ...spaces]
	const tail = active?.value ?? ""

	return (
		<header className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex min-w-0 items-center gap-3">
					<h1 className="truncate text-2xl font-bold">{space.name}</h1>
					{space.archived && <Badge variant="secondary">Archiviert</Badge>}
				</div>
				{options.length > 1 && (
					<Select
						value={String(space.id)}
						onValueChange={v => router.push(`/space/${v}${tail}`)}
					>
						<SelectTrigger className="w-56" aria-label="Space wechseln">
							<SelectValue>{space.name}</SelectValue>
						</SelectTrigger>
						<SelectContent>
							{options.map(s => (
								<SelectItem key={s.id} value={String(s.id)}>
									{s.name}
									{s.archived ? " (archiviert)" : ""}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				)}
			</div>
			<Tabs value={active?.value ?? ""}>
				<TabsList>
					{TABS.map(t => (
						<TabsTrigger
							key={t.value}
							value={t.value}
							nativeButton={false}
							render={<Link href={base + t.value} />}
						>
							{t.label}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
		</header>
	)
}
