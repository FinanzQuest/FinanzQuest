import type { LessonMeta, PathDef, PathId } from "./types"

const LESSON_XP = 20
const CHECKPOINT_XP = 50
// keep in sync with dbinit/seed/tutorial_catalog.sql
const LESSON_REWARD = 100
const CHECKPOINT_REWARD = 500
const CHECKPOINT_MIN_SCORE = 0.7

interface PathSeed extends Omit<PathDef, "lessonIds"> {
	/** slugs; titles live in messages (tutorial.lessons.<pathId>.<slug>) */
	lessons: string[]
}

const seeds: PathSeed[] = [
	{
		id: "grundlagen",
		icon: "sprout",
		asset: { kind: "fund", tier: "base" },
		requires: [],
		status: "available",
		lessons: [
			"warum-vorsorgen",
			"rendite-zinseszins",
			"risiko-streuung",
			"etf-sparplan",
			"checkpoint",
		],
	},
	{
		id: "aktien",
		asset: { kind: "stock", tier: "base" },
		icon: "trending-up",
		requires: ["grundlagen"],
		status: "available",
		lessons: [
			"unternehmen-bewerten",
			"kgv-kbv-dividende",
			"risiko-kennzahlen",
			"charts-lesen",
			"checkpoint",
		],
	},
	{
		id: "etfs",
		asset: { kind: "fund", tier: "advanced" },
		icon: "pie-chart",
		requires: ["grundlagen"],
		status: "available",
		lessons: [
			"index-bauen",
			"indizes-vergleich",
			"laender-sektoren",
			"kosten-varianten",
			"checkpoint",
		],
	},
	{
		id: "psychologie",
		icon: "brain",
		requires: ["grundlagen"],
		status: "available",
		lessons: [
			"crashs",
			"panik-simulation",
			"time-in-market",
			"einmal-vs-sparplan",
			"rebalancing",
			"checkpoint",
		],
	},
	{
		id: "anleihen",
		asset: { kind: "bond", tier: "base" },
		icon: "landmark",
		requires: ["aktien"],
		status: "available",
		lessons: [
			"wie-anleihen-funktionieren",
			"zinsen-und-kurse",
			"bonitaet",
			"anleihen-im-portfolio",
			"checkpoint",
		],
	},
	{
		id: "portfolio",
		asset: { kind: "stock", tier: "advanced" },
		icon: "sigma",
		requires: ["aktien", "anleihen"],
		status: "available",
		lessons: [
			"rendite-volatilitaet-mathe",
			"kovarianz-korrelation",
			"sharpe-alpha-beta",
			"efficient-frontier",
			"capm",
			"optionen-griechen",
			"checkpoint",
		],
	},
	{
		id: "krypto",
		icon: "bitcoin",
		asset: { kind: "crypto", tier: "base" },
		requires: ["aktien"],
		status: "available",
		lessons: [
			"was-ist-krypto",
			"schwankungen",
			"risiken-fallen",
			"checkpoint",
		],
	},
	{
		id: "krypto-vertiefung",
		icon: "bitcoin",
		asset: { kind: "crypto", tier: "advanced" },
		requires: ["krypto"],
		status: "available",
		lessons: [
			"krypto-im-portfolio",
			"blockchain-technik",
			"checkpoint",
		],
	},
	{
		id: "rohstoffe",
		icon: "gem",
		asset: { kind: "commodity", tier: "base" },
		requires: ["aktien"],
		status: "available",
		lessons: [
			"was-sind-rohstoffe",
			"gold-safe-haven",
			"angebot-nachfrage",
			"checkpoint",
		],
	},
	{
		id: "rohstoffe-vertiefung",
		icon: "gem",
		asset: { kind: "commodity", tier: "advanced" },
		requires: ["rohstoffe"],
		status: "available",
		lessons: [
			"rohstoffe-im-portfolio",
			"futures-contango",
			"checkpoint",
		],
	},
	{
		id: "steuern",
		icon: "receipt",
		requires: ["grundlagen"],
		status: "soon",
		lessons: [],
	},
	{
		id: "spekulation",
		icon: "dices",
		requires: ["grundlagen"],
		status: "soon",
		lessons: [],
	},
]

export const paths: PathDef[] = seeds.map(({ lessons, ...p }) => ({
	...p,
	lessonIds: lessons.map(slug => `${p.id}.${slug}`),
}))

export const lessonMetas: LessonMeta[] = seeds.flatMap(p =>
	p.lessons.map(slug => {
		const checkpoint = slug === "checkpoint"
		return {
			id: `${p.id}.${slug}`,
			pathId: p.id,
			slug,
			xp: checkpoint ? CHECKPOINT_XP : LESSON_XP,
			virtualCashReward: checkpoint ? CHECKPOINT_REWARD : LESSON_REWARD,
			minScore: checkpoint ? CHECKPOINT_MIN_SCORE : 0,
			checkpoint,
		}
	})
)

const pathById = new Map(paths.map(p => [p.id, p]))
const lessonById = new Map(lessonMetas.map(l => [l.id, l]))

export const getPath = (id: string): PathDef | undefined =>
	pathById.get(id as PathId)
export const getLessonMeta = (id: string): LessonMeta | undefined =>
	lessonById.get(id)
export const pathLessons = (id: PathId): LessonMeta[] =>
	(pathById.get(id)?.lessonIds ?? []).flatMap(l => lessonById.get(l) ?? [])

/** Translator accepting any key (dynamic catalog keys can't be statically typed). */
type Translate = (key: never) => string

export const pathTitle = (t: Translate, pathId: string) =>
	t(`paths.${pathId}.title` as never)
export const pathDescription = (t: Translate, pathId: string) =>
	t(`paths.${pathId}.description` as never)
/** `lessonId` is `<pathId>.<slug>`; keys are nested because ids contain a dot. */
export const lessonTitle = (t: Translate, lessonId: string) =>
	t(`lessons.${lessonId}.title` as never)
