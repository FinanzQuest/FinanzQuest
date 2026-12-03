import { z } from "zod"

// No custom messages: zodErrorMap (signup/form_schema) translates by issue code.
export const formSchema = z.object({
	email: z.string().trim().email(),
	password: z.string().trim().min(1),
	rememberUser: z.boolean(),
})
