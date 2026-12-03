import { getTranslations } from "next-intl/server"
import { ErrorCard } from "@/components/cards/cards"
import { PageShell } from "@/components/page_shell"
import type { Client } from "@/database/custom_types"
import { getServerClient, getUser } from "@/lib/auth"
import { hasSpecialRoles } from "@/lib/db"
import { getServerFormatters } from "@/lib/server_formatters"
import { AdminUsersTable } from "./table"

export default async function Page() {
	const t = await getTranslations("admin")
	const { numberFormat } = await getServerFormatters()
	const client = await getServerClient()
	{
		const { error, hasPermission } = await hasSpecialRoles(["admin"], client)

		if (error || !hasPermission) {
			return (
				<ErrorCard
					error={
						error
							? new Error(t("errors.detail", { message: error.message }))
							: new Error(t("errors.permissionDenied"))
					}
				/>
			)
		}
	}

	const [{ error, stats, users }, { user }] = await Promise.all([
		dataFetcher(client),
		getUser(),
	])

	if (error) {
		return (
			<ErrorCard
				error={new Error(t("errors.detail", { message: error.message }))}
			/>
		)
	}

	return (
		<PageShell className="max-w-none">
			<div className="flex flex-col gap-4">
				<div className="flex flex-col gap-2">
					<span className="text-sm text-muted-foreground">
						{t("page.userCount")}
					</span>
					<span className="text-[clamp(2.5rem,6vw,4rem)] leading-none font-extrabold number tabular-nums tracking-tight">
						{numberFormat.format(stats.user_count)}
					</span>
				</div>
				<div className="flex flex-row gap-x-10 gap-y-4 flex-wrap">
					<div className="flex flex-col gap-1">
						<span className="text-sm uppercase tracking-wide text-muted-foreground">
							{t("page.students")}
						</span>
						<span className="text-xl font-semibold number tabular-nums">
							{numberFormat.format(stats.student_count)}
						</span>
					</div>
					<div className="flex flex-col gap-1">
						<span className="text-sm uppercase tracking-wide text-muted-foreground">
							{t("page.teachers")}
						</span>
						<span className="text-xl font-semibold number tabular-nums">
							{numberFormat.format(stats.teacher_count)}
						</span>
					</div>
				</div>
			</div>
			<div className="flex flex-col gap-4 w-full grow">
				<AdminUsersTable data={users} currentUserId={user?.id ?? null} />
			</div>
		</PageShell>
	)
}

const dataFetcher = async (client: Client) => {
	const [
		{ data: users, error: userError },
		{ data: stats, error: statsError },
	] = await Promise.all([
		client.schema("users").from("admin_overview").select("*").limit(1000),
		client
			.schema("users")
			// NULL = all spaces; nullable in SQL but generated as number
			.rpc("stats", { p_space_id: null as unknown as number })
			.maybeSingle(),
	])

	if (userError || statsError || !users || !stats) {
		return {
			error: userError || statsError || new Error("No data found"),
			users: null,
			stats: null,
		}
	}

	return { error: null, users, stats }
}
