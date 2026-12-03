import { getTranslations } from "next-intl/server"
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

type Translate = Awaited<ReturnType<typeof getTranslations<"validation">>>

function bound(origin: string): "string" | "number" | "array" | "default" {
	if (origin === "string" || origin === "array") return origin
	if (origin === "number" || origin === "int" || origin === "bigint") {
		return "number"
	}
	return "default"
}

/** Translated message for one issue, chosen by `issue.code` and its params. */
function issueMessage(issue: z.core.$ZodIssue, t: Translate): string {
	switch (issue.code) {
		case "invalid_type":
			return t("invalid_type")
		case "too_small": {
			const kind = bound(issue.origin)
			const minimum = Number(issue.minimum)
			if (kind === "string" && minimum === 1) return t("required")
			if (kind === "number" && issue.inclusive === false) {
				return t("too_small.number_exclusive", { minimum })
			}
			return kind === "default"
				? t("too_small.default")
				: t(`too_small.${kind}`, { minimum })
		}
		case "too_big": {
			const kind = bound(issue.origin)
			const maximum = Number(issue.maximum)
			if (kind === "number" && issue.inclusive === false) {
				return t("too_big.number_exclusive", { maximum })
			}
			return kind === "default"
				? t("too_big.default")
				: t(`too_big.${kind}`, { maximum })
		}
		case "invalid_format":
			switch (issue.format) {
				case "email":
					return t("invalid_format.email")
				case "uuid":
					return t("invalid_format.uuid")
				case "url":
					return t("invalid_format.url")
				case "regex":
					return t("invalid_format.regex")
				default:
					return t("invalid_format.default")
			}
		case "not_multiple_of":
			return t("not_multiple_of", { divisor: Number(issue.divisor) })
		case "invalid_value":
			return t("invalid_value")
		case "custom":
			// refinements carry their own (already translated) message
			return issue.message || t("default")
		default:
			return t("default")
	}
}

/**
 * The first Zod issue, translated into the request's locale by its code
 * (not z.config(), which is process-global); `fallback` when there is none.
 */
export async function firstZodError(
	error: z.ZodError,
	fallback: string
): Promise<string> {
	const issue = error.issues[0]
	if (!issue) return fallback
	return issueMessage(issue, await getTranslations("validation"))
}
