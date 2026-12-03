import { defaultLocale, type Locale } from "@/i18n/locales"
import { getLessonMeta } from "../_engine/catalog"
import { lessonParityDiff } from "../_engine/lesson_parity"
import type { LessonDef, PathId } from "../_engine/types"

type PathModule = { lessons: Record<string, LessonDef> }
type PathLoaders = Partial<Record<PathId, () => Promise<PathModule>>>

/** German content: every path; the source of ids, steps and answer keys. */
const dePaths: PathLoaders = {
	grundlagen: () => import("./grundlagen"),
	aktien: () => import("./aktien"),
	etfs: () => import("./etfs"),
	psychologie: () => import("./psychologie"),
	anleihen: () => import("./anleihen"),
	portfolio: () => import("./portfolio"),
	krypto: () => import("./krypto"),
	"krypto-vertiefung": () => import("./krypto_vertiefung"),
	rohstoffe: () => import("./rohstoffe"),
	"rohstoffe-vertiefung": () => import("./rohstoffe_vertiefung"),
}

/**
 * Translations: one line per path once `_content/<path>/<locale>/index.ts`
 * exists, e.g. `grundlagen: () => import("./grundlagen/en"),
		rohstoffe: () => import("./rohstoffe/en"),`. Paths or
 * lessons without a translation fall back to German.
 */
const translatedPaths: Record<Exclude<Locale, "de">, PathLoaders> = {
	en: {
		grundlagen: () => import("./grundlagen/en"),
		aktien: () => import("./aktien/en"),
		anleihen: () => import("./anleihen/en"),
		etfs: () => import("./etfs/en"),
		krypto: () => import("./krypto/en"),
		"krypto-vertiefung": () => import("./krypto_vertiefung/en"),
		portfolio: () => import("./portfolio/en"),
		psychologie: () => import("./psychologie/en"),
		rohstoffe: () => import("./rohstoffe/en"),
		"rohstoffe-vertiefung": () => import("./rohstoffe_vertiefung/en"),
	},
}

async function lessonFrom(
	load: (() => Promise<PathModule>) | undefined,
	lessonId: string
): Promise<LessonDef | undefined> {
	return load ? (await load()).lessons[lessonId] : undefined
}

/** Lesson content in `locale`, or German when the path has no translation of it. */
export async function loadLesson(
	lessonId: string,
	locale: Locale = defaultLocale
): Promise<LessonDef> {
	const meta = getLessonMeta(lessonId)
	if (!meta || !dePaths[meta.pathId]) {
		throw new Error(`Unknown lesson: ${lessonId}`)
	}
	const loadGerman = async () => {
		const lesson = await lessonFrom(dePaths[meta.pathId], lessonId)
		if (!lesson) throw new Error(`Missing lesson content: ${lessonId}`)
		return lesson
	}
	const translated =
		locale === "de"
			? undefined
			: await lessonFrom(translatedPaths[locale][meta.pathId], lessonId)
	if (!translated) return loadGerman()

	if (process.env.NODE_ENV !== "production") {
		const diff = lessonParityDiff(await loadGerman(), translated)
		if (diff.length > 0) {
			console.error(
				`[lesson parity] ${lessonId} (${locale}) does not match de:\n- ${diff.join("\n- ")}`
			)
		}
	}
	return translated
}
