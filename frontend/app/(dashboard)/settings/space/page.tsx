import { connection } from "next/server"
import { Suspense } from "react"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getServerClient } from "@/lib/auth"
import type { MySpaceRow } from "@/lib/space_types"
import { LeaveButton } from "./leave_button"

async function Content() {
	await connection()
	const client = await getServerClient()
	const { data, error } = await (
		client.schema("users") as unknown as {
			rpc(
				fn: "my_space"
			): PromiseLike<{ data: MySpaceRow[] | null; error: unknown }>
		}
	).rpc("my_space")
	const space = data?.[0]
	if (error || !space) {
		return (
			<p className="text-sm text-muted-foreground">
				Dein Space konnte nicht geladen werden.
			</p>
		)
	}
	if (space.is_public) {
		return (
			<p className="text-sm text-muted-foreground">
				Du bist im öffentlichen Bereich. Mit einem Einladungslink deiner
				Lehrkraft kannst du einem Space beitreten.
			</p>
		)
	}
	return (
		<div className="flex flex-col gap-4">
			<p className="text-sm">
				Du bist Mitglied von <span className="font-medium">{space.name}</span>.
			</p>
			<LeaveButton name={space.name} />
		</div>
	)
}

export default function Page() {
	return (
		<>
			<h1 className="text-2xl font-semibold">Space</h1>
			<Card>
				<CardHeader>
					<CardTitle>Dein Space</CardTitle>
					<CardDescription>
						Ein Space ist eine geschlossene Gruppe, z. B. eine Klasse.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Suspense fallback={<Skeleton className="h-16 w-full" />}>
						<Content />
					</Suspense>
				</CardContent>
			</Card>
		</>
	)
}
