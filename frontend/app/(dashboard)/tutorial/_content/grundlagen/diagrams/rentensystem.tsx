"use client"

import { useTranslations } from "next-intl"

export function Rentensystem() {
	const t = useTranslations("tutorial_grundlagen.rentensystem")
	return (
		<div className="grid grid-cols-2 gap-3">
			<div className="flex flex-col gap-1 rounded-xl border bg-muted/40 p-4">
				<span className="text-3xl font-bold text-emerald-500">6 : 1</span>
				<span className="text-sm text-foreground/70">
					{t("workersPerRetiree")}
				</span>
				<span className="text-xs text-muted-foreground/70">{t("before")}</span>
			</div>
			<div className="flex flex-col gap-1 rounded-xl border bg-muted/40 p-4">
				<span className="text-3xl font-bold text-rose-500">2 : 1</span>
				<span className="text-sm text-foreground/70">
					{t("workersPerRetiree")}
				</span>
				<span className="text-xs text-muted-foreground/70">{t("today")}</span>
			</div>
		</div>
	)
}
