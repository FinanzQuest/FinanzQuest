import { getTranslations } from "next-intl/server"
import type React from "react"
import { Suspense } from "react"
import { ErrorCard } from "@/components/cards/cards"
import { PageShell } from "@/components/page_shell"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient, getUser } from "@/lib/auth"
import { getManagedSpaces, getSpace } from "@/lib/space_dashboard"
import { SpaceHeader } from "./space_header"
import { parseSpaceId } from "./space_id"

async function Header({ params }: { params: Promise<{ id: string }> }) {
	const t = await getTranslations("space")
	const spaceId = parseSpaceId((await params).id)
	if (spaceId === null) return <ErrorCard error={new Error(t("invalidId"))} />
	const client = await getServerClient()
	const { user } = await getUser()
	const [space, managed] = await Promise.all([
		getSpace(client, spaceId),
		user ? getManagedSpaces(client, user.id) : null,
	])
	if (space.error) return <ErrorCard error={new Error(space.error.message)} />
	const spaces = managed?.res ?? []
	return (
		<SpaceHeader
			space={{
				id: space.res.id,
				name: space.res.name,
				archived: space.res.archived_at !== null,
			}}
			spaces={spaces}
		/>
	)
}

export default function Layout({
	children,
	params,
}: {
	children: React.ReactNode
	params: Promise<{ id: string }>
}) {
	return (
		<PageShell className="max-w-none">
			<Suspense fallback={<Skeleton className="h-24 w-full rounded-xl" />}>
				<Header params={params} />
			</Suspense>
			{children}
		</PageShell>
	)
}
