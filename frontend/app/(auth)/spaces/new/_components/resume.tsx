"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { takeResumeTicket } from "./pending_key"

/**
 * After login/signup/email confirmation the user lands on / or /new_depot
 * (the confirmation mail hardcodes next=/new_depot). With a pending space
 * setup key in this tab, continue the wizard once.
 */
export function ResumeSpaceSetup() {
	const router = useRouter()
	useEffect(() => {
		if (takeResumeTicket()) router.replace("/spaces/new")
	}, [router])
	return null
}
