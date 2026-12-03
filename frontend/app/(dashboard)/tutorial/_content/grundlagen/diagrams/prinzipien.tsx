"use client"

import { useTranslations } from "next-intl"

const PRINCIPLES = [
	{ number: "01", key: "p1" },
	{ number: "02", key: "p2" },
	{ number: "03", key: "p3" },
	{ number: "04", key: "p4" },
	{ number: "05", key: "p5" },
] as const

export function Prinzipien({ from, to }: { from: number; to: number }) {
	const t = useTranslations("tutorial_grundlagen.prinzipien")
	return (
		<div className="flex flex-col gap-2">
			{PRINCIPLES.slice(from, to).map(p => (
				<div
					key={p.number}
					className="flex items-start gap-4 rounded-xl border bg-muted/40 p-4"
				>
					<span className="w-8 shrink-0 font-mono text-lg font-bold text-emerald-500">
						{p.number}
					</span>
					<div>
						<span className="text-sm font-semibold text-foreground">
							{t(`${p.key}.title`)}
						</span>
						<p className="mt-0.5 text-xs leading-relaxed text-foreground/60">
							{t(`${p.key}.desc`)}
						</p>
					</div>
				</div>
			))}
		</div>
	)
}
