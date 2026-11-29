/** Route param -> space id, null if it is not a positive integer. */
export function parseSpaceId(raw: string): number | null {
	const id = Number(raw)
	return Number.isInteger(id) && id > 0 ? id : null
}
