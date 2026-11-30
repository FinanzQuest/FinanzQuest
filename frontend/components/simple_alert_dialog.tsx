import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "./ui/alert-dialog"
export default function SimpleAlertDialog({
	open,
	cancel,
	confirm,
	onConfirm,
	onOpenChange,
	title,
	description,
	destructive = false,
}: {
	open: boolean
	cancel: string
	confirm: string
	onConfirm: () => void
	onOpenChange: (open: boolean) => void
	title?: string | null
	description?: string | null
	/** solid red confirm button for irreversible actions */
	destructive?: boolean
}) {
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter className="w-full flex flex-row !justify-center *:grow">
					<AlertDialogAction
						onClick={onConfirm}
						variant="default"
						className={
							destructive
								? "bg-destructive text-white hover:bg-destructive/90"
								: undefined
						}
					>
						{confirm}
					</AlertDialogAction>
					<AlertDialogCancel variant="outline">{cancel}</AlertDialogCancel>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
}
