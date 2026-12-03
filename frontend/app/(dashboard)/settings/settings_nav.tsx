"use client"

import { Landmark, School, Shield, Trash2, User } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { Suspense } from "react"
import { cn } from "@/lib/utils"

const items = [
	{ href: "/settings", key: "profile", icon: User },
	{ href: "/settings/security", key: "security", icon: Shield },
	{ href: "/settings/depots", key: "depots", icon: Landmark },
	{ href: "/settings/space", key: "space", icon: School },
	{ href: "/settings/account", key: "account", icon: Trash2 },
] as const

function Items() {
	const t = useTranslations("settings.nav")
	const pathname = usePathname()
	return (
		<>
			<span className="hidden px-2 pb-1 text-xs font-medium text-muted-foreground md:block">
				{t("title")}
			</span>
			<nav className="flex flex-row gap-1 overflow-x-auto md:flex-col md:overflow-visible">
				{items.map(item => (
					<Link
						key={item.href}
						href={item.href}
						aria-current={pathname === item.href ? "page" : undefined}
						className={cn(
							"flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap hover:bg-accent/60",
							pathname === item.href && "bg-accent font-medium"
						)}
					>
						<item.icon className="size-4" />
						{t(item.key)}
					</Link>
				))}
			</nav>
		</>
	)
}

/** Inner settings navigation: left column on md+, scrollable tab row on phones. */
export function SettingsNav() {
	return (
		<aside className="flex shrink-0 flex-col gap-1 md:w-52">
			{/* usePathname needs a Suspense boundary for static prerendering */}
			<Suspense fallback={null}>
				<Items />
			</Suspense>
		</aside>
	)
}
