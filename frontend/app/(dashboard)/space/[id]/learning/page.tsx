import { getTranslations } from "next-intl/server"
import { ErrorCard } from "@/components/cards/cards"
import { getServerClient } from "@/lib/auth"
import { parseSpaceId } from "../space_id"
import { LearningTable } from "./learning_table"

export default async function Page(props: { params: Promise<{ id: string }> }) {
	const t = await getTranslations("tutorial.learning")
	const spaceId = parseSpaceId((await props.params).id)
	if (spaceId === null) return <ErrorCard error={new Error(t("invalidId"))} />

	const { data, error } = await (await getServerClient())
		.schema("users")
		.rpc("tutorial_class_overview", { p_space_id: spaceId })
	if (error || !data) {
		return <ErrorCard error={new Error(error?.message ?? t("noData"))} />
	}

	return <LearningTable spaceId={spaceId} data={data} />
}
