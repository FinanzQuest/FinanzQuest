"use client"

import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { startScenario } from "../actions"

export function StartButton({ scenarioId }: { scenarioId: number }) {
	const t = useTranslations("scenarios.start")
	const router = useRouter()
	const [error, setError] = useState<string | null>(null)
	const [pending, startTransition] = useTransition()

	const start = () =>
		startTransition(async () => {
			const { res, error } = await startScenario(scenarioId)
			if (!res) {
				setError(error)
				return
			}
			router.push(`/scenarios/${scenarioId}/run/${res.runId}`)
		})

	return (
		<div className="flex flex-col gap-2">
			<Button onClick={start} disabled={pending} className="w-fit">
				{pending ? t("starting") : t("start")}
			</Button>
			{error && (
				<p role="alert" className="text-sm text-destructive">
					{error}
				</p>
			)}
		</div>
	)
}
