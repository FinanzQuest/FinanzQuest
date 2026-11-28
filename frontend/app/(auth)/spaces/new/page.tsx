import type { Metadata } from "next"
import { Wizard } from "./wizard"

export const metadata: Metadata = {
	title: "Space erstellen | FinanzQuest",
}

export default function Page() {
	return (
		<main className="w-full flex justify-center">
			<Wizard />
		</main>
	)
}
