import { ErrorCard } from "@/components/cards/cards"
import { PageShell } from "@/components/page_shell"
import { getServerClient } from "@/lib/auth"
import { hasSpecialRoles } from "@/lib/db"
import { usersClient } from "../../tutorial/_engine/db_types"
import { LearningTable } from "./learning_table"

export default async function Page() {
	const client = await getServerClient()
	const { error: roleError, hasPermission } = await hasSpecialRoles(
		["admin"],
		client
	)
	if (roleError || !hasPermission) {
		return <ErrorCard error={roleError || new Error("Permission denied")} />
	}

	// until the space dashboard exists: the admin's current space
	const users = usersClient(client)
	const space = await users.rpc("my_space")
	const spaceId = space.data?.[0]?.id
	if (space.error || spaceId === undefined) {
		return <ErrorCard error={new Error(space.error?.message ?? "No space")} />
	}
	const { data, error } = await users.rpc("tutorial_class_overview", {
		p_space_id: spaceId,
	})
	if (error || !data) {
		return <ErrorCard error={new Error(error?.message ?? "No data found")} />
	}

	return (
		<PageShell className="max-w-none">
			<h1 className="text-2xl font-bold">Lernfortschritt</h1>
			<LearningTable data={data} />
		</PageShell>
	)
}
