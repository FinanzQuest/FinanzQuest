import type { Database } from "@/database/types"

type UsersFunctions = Database["users"]["Functions"]

export type ClassOverviewRow =
	UsersFunctions["tutorial_class_overview"]["Returns"][number]
export type ClassLessonRow =
	UsersFunctions["tutorial_class_lessons"]["Returns"][number]
