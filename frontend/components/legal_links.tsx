import Link from "next/link"
import { cn } from "@/lib/utils"

/** Links to the privacy policy (in the app) and the imprint (landing page). */
export function LegalLinks({ className }: { className?: string }) {
	return (
		<nav
			aria-label="Rechtliches"
			className={cn(
				"flex flex-row flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground",
				className
			)}
		>
			<Link
				href="/datenschutz"
				className="hover:text-foreground hover:underline"
			>
				Datenschutz
			</Link>
			<a
				href="https://finanzquest.app/impressum"
				className="hover:text-foreground hover:underline"
			>
				Impressum
			</a>
		</nav>
	)
}
