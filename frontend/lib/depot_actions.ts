"use server"

import { getUser } from "./auth"
import { setActiveDepotId } from "./depot_cookie/server"
import { getUserDepots } from "./depots"
import { positiveId } from "./validation"

/**
 * Makes one of the user's depots the active one. Setting the cookie in a
 * server action re-renders the current route, so page and sidebar switch
 * together.
 */
export async function selectDepot(depotId: number) {
	const parsed = positiveId.safeParse(depotId)
	if (!parsed.success) return { error: { message: "Ungültiges Depot" } }
	const { user } = await getUser()
	if (!user) return { error: { message: "Nicht angemeldet" } }
	const depots = await getUserDepots()
	if (!depots.some(depot => depot.id === parsed.data)) {
		return { error: { message: "Depot nicht gefunden" } }
	}
	await setActiveDepotId(parsed.data, user.id)
	return {}
}
