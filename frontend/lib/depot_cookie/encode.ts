function getCookieSecret(): string {
	return (
		process.env.SUPABASE_JWT_SECRET ??
		process.env.SPACE_KEY_SECRET ??
		"dev-fallback-secret"
	)
}

function toHex(buffer: ArrayBuffer): string {
	return Array.from(new Uint8Array(buffer))
		.map(b => b.toString(16).padStart(2, "0"))
		.join("")
}

function constantTimeEqual(a: string, b: string): boolean {
	if (a.length !== b.length) return false
	let diff = 0
	for (let i = 0; i < a.length; i++) {
		diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
	}
	return diff === 0
}

export async function signature(
	depotId: number,
	userId: string
): Promise<string> {
	const enc = new TextEncoder()
	const key = await crypto.subtle.importKey(
		"raw",
		enc.encode(getCookieSecret()),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"]
	)
	const sig = await crypto.subtle.sign(
		"HMAC",
		key,
		enc.encode(`${userId}:${depotId}`)
	)
	return toHex(sig)
}

export async function encodeDepotCookie(
	depotId: number,
	userId: string
): Promise<string> {
	const sign = await signature(depotId, userId)
	const payload = `${depotId}:${sign}`
	return Buffer.from(payload).toString("base64")
}

export async function decodeDepotCookie(
	encoded: string,
	userId: string
): Promise<{ depotId?: number; valid: boolean }> {
	const decoded = Buffer.from(decodeURIComponent(encoded), "base64").toString(
		"utf-8"
	)
	const split = decoded.split(":")
	if (split.length !== 2) return { depotId: 0, valid: false }
	const [depotId, originalSignature] = split

	const depotIdNumber = Number.parseInt(depotId, 10)
	if (!Number.isInteger(depotIdNumber) || depotIdNumber <= 0) {
		return { depotId: 0, valid: false }
	}

	const sign = await signature(depotIdNumber, userId)
	const valid = constantTimeEqual(sign, originalSignature)

	return { depotId: depotIdNumber, valid }
}
