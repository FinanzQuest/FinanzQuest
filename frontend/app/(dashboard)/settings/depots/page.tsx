import { connection } from "next/server"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient, getUser } from "@/lib/auth"
import { getActiveDepot } from "@/lib/depots"
import { getServerFormatters } from "@/lib/server_formatters"
import {
	CreateDepotDialog,
	DeleteDepotButton,
	RenameDepotDialog,
} from "./depot_controls"

async function Depots() {
	await connection()
	const [t, { formatDateString }] = await Promise.all([
		getTranslations("settings.depots"),
		getServerFormatters(),
	])
	const { user } = await getUser()
	if (!user) return null
	const client = await getServerClient()
	const [{ data }, active] = await Promise.all([
		client
			.schema("depots")
			.from("depots")
			.select("id, name, created, users")
			.contains("users", [user.id])
			.order("id"),
		getActiveDepot(),
	])
	const depots = data ?? []
	const isGuest = user.is_anonymous === true

	return (
		<Card>
			<CardHeader className="flex flex-row items-center justify-between gap-4">
				<CardTitle>{t("yourDepots")}</CardTitle>
				{!isGuest && <CreateDepotDialog />}
			</CardHeader>
			<CardContent className="flex flex-col">
				{depots.map(depot => {
					const members = depot.users.length
					return (
						<div
							key={depot.id}
							className="flex flex-row flex-wrap items-center gap-x-4 gap-y-2 border-b border-dashed py-3 last:border-b-0"
						>
							<div className="flex min-w-0 flex-1 flex-col gap-0.5">
								<div className="flex flex-row items-center gap-2">
									<span className="truncate text-sm font-medium">
										{depot.name}
									</span>
									{depot.id === active?.id && (
										<Badge variant="secondary">{t("active")}</Badge>
									)}
								</div>
								<span className="text-xs text-muted-foreground">
									{t("createdMeta", {
										date: formatDateString(depot.created),
										members,
									})}
								</span>
							</div>
							<div className="flex flex-row gap-2">
								<RenameDepotDialog depotId={depot.id} name={depot.name} />
								<DeleteDepotButton
									depotId={depot.id}
									name={depot.name}
									shared={members > 1}
								/>
							</div>
						</div>
					)
				})}
			</CardContent>
		</Card>
	)
}

export default async function Page() {
	const t = await getTranslations("settings.depots")
	return (
		<>
			<h1 className="text-2xl font-semibold">{t("title")}</h1>
			<Suspense fallback={<Skeleton className="h-56 w-full rounded-xl" />}>
				<Depots />
			</Suspense>
		</>
	)
}
