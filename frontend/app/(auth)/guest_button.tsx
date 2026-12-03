import Link from "next/link"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"

/** Starts a guest session (see /try). */
export default function GuestButton() {
	const t = useTranslations("auth")
	return (
		<Button
			variant="outline"
			className="w-full"
			nativeButton={false}
			render={<Link href="/try" />}
		>
			{t("guestButton")}
		</Button>
	)
}
