import { ErrorCard } from "@/components/cards/cards"
import { getServerClient } from "@/lib/auth"
import { usersClient } from "../../../tutorial/_engine/db_types"
import { parseSpaceId } from "../space_id"
import { LearningTable } from "./learning_table"

export default async function Page(props: { params: Promise<{ id: string }> }) {
	const spaceId = parseSpaceId((await props.params).id)
	if (spaceId === null) return <ErrorCard error={new Error("Ungültige ID")} />

	const { data, error } = await usersClient(await getServerClient()).rpc(
		"tutorial_class_overview",
		{ p_space_id: spaceId }
	)
	if (error || !data) {
		return <ErrorCard error={new Error(error?.message ?? "No data found")} />
	}

	return <LearningTable spaceId={spaceId} data={data} />
}
