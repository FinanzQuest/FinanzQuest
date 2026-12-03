"use client"

import { useTranslations } from "next-intl"

const riskItems = [
	{ key: "savings", risk: 1 },
	{ key: "govBonds", risk: 2 },
	{ key: "etfs", risk: 3 },
	{ key: "stocks", risk: 4 },
	{ key: "crypto", risk: 5 },
] as const

const riskColor: Record<number, string> = {
	1: "bg-emerald-500",
	2: "bg-yellow-300",
	3: "bg-amber-500",
	4: "bg-orange-600",
	5: "bg-rose-500",
}

export function RisikoSkala() {
	const t = useTranslations("tutorial_grundlagen.risikoSkala")
	return (
		<div className="flex flex-col gap-3">
			{riskItems.map(item => (
				<div
					key={item.key}
					className="flex flex-col gap-2 rounded-xl border bg-muted/40 p-4"
				>
					<div className="flex flex-wrap items-baseline justify-between gap-x-3">
						<span className="text-sm font-semibold text-foreground">
							{t(`${item.key}.label`)}
						</span>
						<span className="text-xs text-foreground/60">
							{t("returnLabel", { value: t(`${item.key}.rendite`) })}
						</span>
					</div>
					<div className="flex items-center gap-2">
						<div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
							<div
								className={`h-full rounded-full transition-all ${riskColor[item.risk]}`}
								style={{ width: `${item.risk * 20}%` }}
							/>
						</div>
						<span className="w-20 text-right text-xs text-muted-foreground">
							{t(`levels.${item.risk}`)}
						</span>
					</div>
					<p className="text-xs text-foreground/60">{t(`${item.key}.desc`)}</p>
				</div>
			))}
		</div>
	)
}
