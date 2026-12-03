import { useTranslations } from "next-intl"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog"
import { NewUserForm } from "./forms"

export function NewUserDialog({
	onSubmit,
	trigger,
}: {
	trigger?: React.ReactElement
	onSubmit?: (data: {
		user_name: string
		email: string
		password: string
	}) => void
}) {
	const t = useTranslations("admin.newUserDialog")
	const [open, setOpen] = useState(false)

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger
				render={trigger ?? <Button variant="outline">{t("trigger")}</Button>}
			/>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{t("title")}</DialogTitle>
					<DialogDescription>{t("description")}</DialogDescription>
				</DialogHeader>
				<NewUserForm
					onSubmit={(...args) => {
						setOpen(false)
						onSubmit?.(...args)
					}}
				/>
			</DialogContent>
		</Dialog>
	)
}
