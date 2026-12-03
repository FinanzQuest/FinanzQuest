import { getTranslations } from "next-intl/server"
import { ErrorCard } from "@/components/cards/cards"
import { PageShell } from "@/components/page_shell"
import { getServerClient } from "@/lib/auth"
import { uuidString } from "@/lib/validation"
import { DepotTable } from "./table"

export default async function Page({
	searchParams,
}: {
	searchParams: Promise<{ user_id?: string }>
}) {
	const t = await getTranslations("admin")
	const { user_id } = await searchParams
	if (user_id !== undefined && !uuidString.safeParse(user_id).success) {
		return <ErrorCard error={new Error(t("errors.invalidUserId"))} />
	}
	const { depots, error, profile } = await dataFetcher(user_id)

	if (error) {
		return (
			<ErrorCard
				error={new Error(t("errors.detail", { message: error.message }))}
			/>
		)
	}

	return (
		<PageShell className="gap-6 max-w-none">
			<div>
				{profile?.name && (
					<div className="text-muted-foreground">
						{t("depots.page.depotsOf")}
					</div>
				)}
				<h1 className="text-2xl font-bold tracking-tight">
					{profile?.name ?? t("depots.page.allDepots")}
				</h1>
			</div>
			<DepotTable data={depots ?? []} />
		</PageShell>
	)
}

async function dataFetcher(user_id?: string) {
	const client = await getServerClient()
	const depotQuery = client
		.schema("depots")
		.from("depot_overview")
		.select("*")
		.limit(1000)

	const [
		{ data: depots, error: depotError },
		{ data: profile, error: profileError },
	] = await Promise.all([
		user_id ? depotQuery.contains("all_ids", [user_id]) : depotQuery,
		user_id
			? client
					.schema("users")
					.from("profile")
					.select("name")
					.eq("user_id", user_id)
					.maybeSingle()
			: Promise.resolve({ data: null, error: null }),
	])

	const fetchError = depotError ?? profileError
	if (fetchError) {
		return {
			error: new Error(fetchError.message),
			depots: [],
			profile: null,
		}
	}

	return { error: null, depots: depots ?? [], profile }
}
