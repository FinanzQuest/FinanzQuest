import Link from "next/link"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

/** Shown to guests: these settings need a real account. */
export function GuestHint() {
	return (
		<Alert>
			<AlertTitle>Dafür brauchst du ein Konto</AlertTitle>
			<AlertDescription>
				Als Gast kannst du diese Einstellungen nicht ändern.{" "}
				<Link
					href="/signup"
					className="font-medium text-foreground underline underline-offset-2"
				>
					Konto erstellen
				</Link>{" "}
				– dein Depot bleibt erhalten.
			</AlertDescription>
		</Alert>
	)
}
