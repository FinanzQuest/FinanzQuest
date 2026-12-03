import { z } from "zod"

/** Positive database integer primary key. */
export const positiveId = z.number().int().positive()

/** Standard UUID identifier (auth user id, space key id). */
export const uuidString = z.uuid()

/** Trimmed non-empty short text with an upper length bound. */
export function trimmedText(max: number, min = 1) {
	return z.string().trim().min(min).max(max)
}

/** Validated email address. */
export const emailString = z.email().trim().max(254)

/** Non-empty password (minimum 8 chars matches signup rules). */
export const passwordString = z.string().trim().min(8).max(200)

/** Returns the first Zod error message, or `fallback` when omitted. */
export function firstZodError(error: z.ZodError, fallback: string): string {
	return error.issues[0]?.message ?? fallback
}
