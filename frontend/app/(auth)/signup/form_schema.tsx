import type { useTranslations } from "next-intl"
import { z } from "zod"

// No custom messages: the server translates by issue code (firstZodError),
// the client via zodErrorMap below.

export const name = z
	.string()
	.trim()
	.regex(/^[\w\s]*$/)
	.min(1)
	.max(100)

export const email = z.email().trim()

export const password = z.string().trim().min(8)

export const formSchema = z
	.object({
		fullName: name,
		email: email,
		password: password,
		confirmPassword: password,
		termsAccepted: z.boolean(),
	})
	.superRefine(({ password, confirmPassword }, ctx) => {
		if (password === confirmPassword) {
			return
		}
		ctx.addIssue({
			code: "custom",
			params: { key: "passwordMismatch" },
			path: ["confirmPassword"],
		})
	})

/**
 * Client-side message map for zodResolver(formSchema, { error }): the
 * generic validation messages by issue code, plus the two form-specific rules.
 */
export function zodErrorMap(
	tv: ReturnType<typeof useTranslations<"validation">>,
	ta: ReturnType<typeof useTranslations<"auth">>
) {
	return (issue: z.core.$ZodRawIssue): string => {
		if (issue.path?.[0] === "termsAccepted") return ta("signup.termsRequired")
		switch (issue.code) {
			case "custom":
				return issue.params?.key === "passwordMismatch"
					? ta("signup.passwordMismatch")
					: tv("default")
			case "too_small": {
				const minimum = Number(issue.minimum)
				if (issue.origin === "string") {
					return minimum === 1
						? tv("required")
						: tv("too_small.string", { minimum })
				}
				return tv("too_small.default")
			}
			case "too_big":
				return issue.origin === "string"
					? tv("too_big.string", { maximum: Number(issue.maximum) })
					: tv("too_big.default")
			case "invalid_format":
				return issue.format === "email"
					? tv("invalid_format.email")
					: issue.format === "regex"
						? tv("invalid_format.regex")
						: tv("invalid_format.default")
			case "invalid_type":
				return tv("invalid_type")
			default:
				return tv("default")
		}
	}
}
