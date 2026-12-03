"use client"
import { LogOut, Settings, UserIcon } from "lucide-react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { logout } from "@/app/(auth)/actions"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export default function User({
	collapsed,
	user,
	isGuest = false,
	spaceName = null,
}: {
	collapsed?: boolean
	/** loaded by the dashboard layout */
	user: { name: string | null; email: string | null } | null
	isGuest?: boolean
	/** name of the user's (non-public) space */
	spaceName?: string | null
}) {
	const t = useTranslations("nav.user")
	const [confirmOpen, setConfirmOpen] = useState(false)
	const userData = isGuest ? { name: t("guestName"), email: null } : user
	const trigger = collapsed ? (
		<DropdownMenuTrigger className="aspect-square rounded-lg flex flex-row outline-none text-sm border-input gap-1 items-center overflow-hidden">
			<UserIcon className="size-6 mx-auto my-auto" />
		</DropdownMenuTrigger>
	) : (
		<DropdownMenuTrigger className="rounded-t-2xl border-b flex flex-row outline-none text-sm border-input gap-1 items-center overflow-hidden">
			<div className="flex flex-col items-start overflow-hidden px-3 p-2">
				<div className="text-sm">{userData?.name}</div>
				<div className="text-muted-foreground text-xs font-normal text-ellipsis w-full overflow-hidden">
					{userData?.email}
				</div>
				{spaceName && (
					<div className="text-muted-foreground text-xs font-normal truncate w-full">
						{spaceName}
					</div>
				)}
			</div>
		</DropdownMenuTrigger>
	)

	return (
		<>
			<DropdownMenu>
				{trigger}
				<DropdownMenuContent side="right" align="start" sideOffset={10}>
					<DropdownMenuGroup>
						<DropdownMenuLabel>
							<div className="text-base text-foreground">{userData?.name}</div>
							<div>{userData?.email}</div>
						</DropdownMenuLabel>
						<DropdownMenuSeparator />
						<DropdownMenuItem render={<Link href="/settings" />}>
							<Settings />
							{t("settings")}
						</DropdownMenuItem>
						<DropdownMenuItem
							variant="destructive"
							onClick={() => (isGuest ? setConfirmOpen(true) : logout())}
						>
							<LogOut />
							{t("logout")}
						</DropdownMenuItem>
					</DropdownMenuGroup>
				</DropdownMenuContent>
			</DropdownMenu>
			<SimpleAlertDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				title={t("guestDialog.title")}
				description={t("guestDialog.description")}
				confirm={t("guestDialog.confirm")}
				destructive
				cancel={t("guestDialog.cancel")}
				onConfirm={() => {
					// close first: Cache Components keeps the layout's client state
					// across navigations, so an open dialog reappears after next login
					setConfirmOpen(false)
					logout()
				}}
			/>
		</>
	)
}
