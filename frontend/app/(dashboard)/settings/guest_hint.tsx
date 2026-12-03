import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

/** Shown to guests: these settings need a real account. */
export async function GuestHint() {
	const t = await getTranslations("settings.guestHint")
	return (
		<Alert>
			<AlertTitle>{t("title")}</AlertTitle>
			<AlertDescription>
				{t("body")}{" "}
				<Link
					href="/signup"
					className="font-medium text-foreground underline underline-offset-2"
				>
					{t("createAccount")}
				</Link>{" "}
				– {t("keep")}
			</AlertDescription>
		</Alert>
	)
}
