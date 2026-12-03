import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { PageShell } from "@/components/page_shell"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient } from "@/lib/auth"
import type {
	ScenarioAdminRow,
	ScenarioRuleRow,
} from "../../../scenarios/_lib/scenario_types"
import { getRunCounts, requireAdmin } from "../_lib/admin_db"
import { type FormAsset, ScenarioForm } from "./scenario_form"

type Params = Promise<{ id: string }>

async function BackLink() {
	const t = await getTranslations("scenarios.admin")
	return (
		<Link
			href="/admin/scenarios"
			className="w-fit text-sm text-muted-foreground hover:text-foreground"
		>
			{t("back")}
		</Link>
	)
}

export default function Page({ params }: { params: Params }) {
	return (
		<PageShell className="max-w-4xl">
			<Suspense fallback={<Skeleton className="h-5 w-32" />}>
				<BackLink />
			</Suspense>
			<Suspense fallback={<Skeleton className="h-96 w-full" />}>
				<Editor params={params} />
			</Suspense>
		</PageShell>
	)
}

async function Editor({ params }: { params: Params }) {
	// per user: the auth client reads the clock before the cookies
	await connection()
	const t = await getTranslations("scenarios.admin")
	const db = await requireAdmin()
	const raw = (await params).id
	if (raw === "new") {
		return (
			<>
				<h1 className="text-2xl font-bold">{t("newTitle")}</h1>
				<ScenarioForm scenario={null} asset={null} rules={[]} events={[]} />
			</>
		)
	}
	const id = Number(raw)
	if (!Number.isInteger(id)) notFound()

	const [sc, rules, events, runCounts] = await Promise.all([
		db.from("scenarios").select("*").eq("id", id).maybeSingle(),
		db.from("scenario_rules").select("*").eq("scenario_id", id).order("id"),
		db
			.from("scenario_events")
			.select("*")
			.eq("scenario_id", id)
			.order("event_date"),
		getRunCounts(db),
	])
	if (!sc.data) notFound()

	const client = await getServerClient()
	const { data: asset } = await client
		.schema("api")
		.from("assets")
		.select("id, symbol, name, asset_type")
		.eq("id", sc.data.asset_id)
		.maybeSingle()

	const runs = runCounts.get(id) ?? 0

	return (
		<>
			<h1 className="text-2xl font-bold">{sc.data.title}</h1>
			<ScenarioForm
				scenario={sc.data as ScenarioAdminRow}
				asset={asset as FormAsset | null}
				rules={(rules.data ?? []) as ScenarioRuleRow[]}
				events={events.data ?? []}
				runs={runs}
			/>
		</>
	)
}
