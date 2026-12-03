import { useTranslations } from "next-intl"
import Link from "next/link"

/**
 * Shown to anonymous guests above the page content: a card in the content
 * column (left of it the floating sidebar toggle on desktop).
 */
export function GuestBanner() {
	const t = useTranslations("nav.guestBanner")
	return (
		<div className="mx-4 mt-2 shrink-0 rounded-xl border bg-card px-4 py-2 text-center text-xs text-muted-foreground md:ml-12 md:mr-12 md:text-sm">
			{t("text")}{" "}
			<Link
				href="/signup"
				className="font-medium text-foreground underline underline-offset-2"
			>
				{t("cta")}
			</Link>
		</div>
	)
}
