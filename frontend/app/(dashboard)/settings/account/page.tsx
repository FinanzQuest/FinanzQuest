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
import { getUser } from "@/lib/auth"
import { DeleteAccountForm } from "./delete_form"

async function Form() {
	await connection()
	const { user } = await getUser()
	if (!user) return null
	return <DeleteAccountForm isGuest={user.is_anonymous === true} />
}

export default function Page() {
	return (
		<>
			<h1 className="text-2xl font-semibold">Konto löschen</h1>
			<Card className="border-destructive/50">
				<CardHeader>
					<CardTitle className="text-destructive">
						Konto endgültig löschen
					</CardTitle>
					<CardDescription>
						Das kann nicht rückgängig gemacht werden.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-6">
					<ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
						<li>
							Depots, in denen du allein bist, werden mit allen Positionen und
							Transaktionen gelöscht.
						</li>
						<li>Dein Lernfortschritt wird gelöscht.</li>
						<li>
							Aus gemeinsamen Depots wirst du entfernt; sie bleiben für die
							anderen Mitglieder bestehen.
						</li>
					</ul>
					<Suspense fallback={<Skeleton className="h-24 w-full" />}>
						<Form />
					</Suspense>
				</CardContent>
			</Card>
		</>
	)
}
