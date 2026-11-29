/**
 * Sanitises a post-login `next` target: same-site relative paths only.
 * "//evil.example", "https://…" or backslash tricks would be open redirects.
 * Returns `fallback` for anything else.
 */
export function safeNext(
	value: string | null | undefined,
	fallback = "/"
): string {
	if (!value || value.length > 512) return fallback
	if (!value.startsWith("/") || value.startsWith("//")) return fallback
	if (value.includes("\\")) return fallback
	// control characters (header/URL parser tricks)
	for (let i = 0; i < value.length; i++) {
		const c = value.charCodeAt(i)
		if (c < 0x20 || c === 0x7f) return fallback
	}
	return value
}
