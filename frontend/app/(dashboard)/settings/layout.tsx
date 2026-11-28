import type { ReactNode } from "react"
import { PageShell } from "@/components/page_shell"
import { SettingsNav } from "./settings_nav"

export default function SettingsLayout({ children }: { children: ReactNode }) {
	return (
		<PageShell>
			<div className="flex flex-col gap-6 md:flex-row md:gap-10">
				<SettingsNav />
				<div className="flex min-w-0 flex-1 flex-col gap-6">{children}</div>
			</div>
		</PageShell>
	)
}
