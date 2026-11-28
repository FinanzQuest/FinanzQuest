import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"

// Space creation keys: stateless signed tokens minted by a platform admin.
// Format: v1.<b64url(JSON{kid,iat,exp,note})>.<b64url(HMAC-SHA256)>
// The database redeems the key id (kid) once (users.create_space), so a token
// is single-use even though it is stateless.

type Result<T> =
	| { res: T; error: null }
	| { res: null; error: { message: string } }

export interface SpaceKeyPayload {
	kid: string
	iat: number
	exp: number
	note: string
}

const VERSION = "v1"
const MIN_SECRET_BYTES = 32
const B64URL = /^[A-Za-z0-9_-]+$/

/** Fails closed: missing or short secret means no minting, no verifying. */
function getSecret(): Buffer | null {
	const raw = process.env.SPACE_KEY_SECRET
	if (!raw) return null
	const secret = Buffer.from(raw, "utf8")
	return secret.length >= MIN_SECRET_BYTES ? secret : null
}

function sign(secret: Buffer, payloadB64: string): Buffer {
	return createHmac("sha256", secret)
		.update(`${VERSION}.${payloadB64}`)
		.digest()
}

/** `exp` in unix seconds. */
export function mintSpaceKey(input: {
	kid: string
	exp: number
	note: string
}): Result<string> {
	const secret = getSecret()
	if (!secret) {
		return { res: null, error: { message: "Space key secret not configured" } }
	}
	const payload: SpaceKeyPayload = {
		kid: input.kid,
		iat: Math.floor(Date.now() / 1000),
		exp: input.exp,
		note: input.note,
	}
	const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url")
	const sig = sign(secret, payloadB64).toString("base64url")
	return { res: `${VERSION}.${payloadB64}.${sig}`, error: null }
}

export function verifySpaceKey(token: string): Result<SpaceKeyPayload> {
	const invalid = { res: null, error: { message: "Invalid key" } } as const
	const secret = getSecret()
	if (!secret) {
		return { res: null, error: { message: "Space key secret not configured" } }
	}
	if (typeof token !== "string" || token.length > 2048) return invalid

	const parts = token.split(".")
	if (parts.length !== 3 || parts[0] !== VERSION) return invalid
	const [, payloadB64, sigB64] = parts
	if (!B64URL.test(payloadB64) || !B64URL.test(sigB64)) return invalid

	const expected = sign(secret, payloadB64)
	const given = Buffer.from(sigB64, "base64url")
	if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
		return invalid
	}

	let parsed: unknown
	try {
		parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"))
	} catch {
		return invalid
	}
	if (typeof parsed !== "object" || parsed === null) return invalid
	const p = parsed as Record<string, unknown>
	if (
		typeof p.kid !== "string" ||
		p.kid.length === 0 ||
		typeof p.note !== "string" ||
		typeof p.iat !== "number" ||
		typeof p.exp !== "number" ||
		!Number.isFinite(p.iat) ||
		!Number.isFinite(p.exp)
	) {
		return invalid
	}
	if (p.exp <= Math.floor(Date.now() / 1000)) {
		return { res: null, error: { message: "Key expired" } }
	}
	return {
		res: { kid: p.kid, iat: p.iat, exp: p.exp, note: p.note },
		error: null,
	}
}
