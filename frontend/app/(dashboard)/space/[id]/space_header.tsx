"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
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
	{ value: "", key: "overview" },
	{ value: "/learning", key: "learning" },
	{ value: "/settings", key: "settings" },
] as const

export function SpaceHeader({
	space,
	spaces,
}: {
	space: ManagedSpace
	spaces: ManagedSpace[]
}) {
	const t = useTranslations("space.header")
	const pathname = usePathname()
	const router = useRouter()
	const base = `/space/${space.id}`
	const active = TABS.find(
		tab => tab.value && pathname.startsWith(base + tab.value)
	)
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
					{space.archived && <Badge variant="secondary">{t("archived")}</Badge>}
				</div>
				{options.length > 1 && (
					<Select
						value={String(space.id)}
						onValueChange={v => router.push(`/space/${v}${tail}`)}
					>
						<SelectTrigger className="w-56" aria-label={t("switchSpace")}>
							<SelectValue>{space.name}</SelectValue>
						</SelectTrigger>
						<SelectContent>
							{options.map(s => (
								<SelectItem key={s.id} value={String(s.id)}>
									{s.name}
									{s.archived ? t("archivedSuffix") : ""}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				)}
			</div>
			<Tabs value={active?.value ?? ""}>
				<TabsList>
					{TABS.map(tab => (
						<TabsTrigger
							key={tab.value}
							value={tab.value}
							nativeButton={false}
							render={<Link href={base + tab.value} />}
						>
							{t(`tabs.${tab.key}`)}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
		</header>
	)
}
