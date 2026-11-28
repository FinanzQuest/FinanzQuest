"use client"

import { type ReactNode, useState } from "react"
import SimpleDialog from "@/components/simple_dialog"
import { Button } from "@/components/ui/button"

/** "Ändern" button that opens a dialog; children get a close callback. */
export function EditDialog({
	title,
	description,
	label = "Ändern",
	children,
}: {
	title: string
	description?: string
	label?: string
	children: (close: () => void) => ReactNode
}) {
	const [open, setOpen] = useState(false)
	return (
		<>
			<Button variant="outline" size="sm" onClick={() => setOpen(true)}>
				{label}
			</Button>
			<SimpleDialog
				open={open}
				onOpenChange={setOpen}
				title={title}
				description={description}
			>
				{children(() => setOpen(false))}
			</SimpleDialog>
		</>
	)
}
