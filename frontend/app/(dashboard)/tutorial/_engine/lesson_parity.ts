import type { Exercise, LessonDef, Step } from "./types"

type Shape = Record<string, string | number | boolean | null>

/** What scoring depends on; must be identical in every locale. */
function exerciseShape(e: Exercise): Shape {
	switch (e.kind) {
		case "mc":
			return { kind: e.kind, options: e.options.length, correct: e.correct }
		case "true_false":
			return { kind: e.kind, correct: e.correct }
		case "slider":
			return {
				kind: e.kind,
				min: e.min,
				max: e.max,
				step: e.step,
				correct: e.correct,
				tolerance: e.tolerance,
			}
		case "order":
			return { kind: e.kind, items: e.items.length }
		case "match":
			return { kind: e.kind, pairs: e.pairs.length }
	}
}

function stepShape(step: Step): Shape {
	if (step.type === "card") {
		return {
			type: step.type,
			slot: step.slot ?? null,
			diagram: step.diagram != null,
		}
	}
	return { type: step.type, ...exerciseShape(step.exercise) }
}

function stepLabel(step: Step, index: number): string {
	const what =
		step.type === "card"
			? `card "${step.title}"`
			: `exercise ${step.exercise.kind}`
	return `step ${index + 1} (${what})`
}

const exerciseCount = (lesson: LessonDef) =>
	lesson.steps.filter(s => s.type === "exercise").length

/**
 * Locale-independent differences between a translated lesson and its German
 * source (id, step kinds and order, exercise count, answer keys); [] when the
 * translation is faithful. Prose is not compared.
 */
export function lessonParityDiff(
	source: LessonDef,
	translated: LessonDef
): string[] {
	const diff: string[] = []
	if (source.id !== translated.id) {
		diff.push(`id: de "${source.id}", translated "${translated.id}"`)
	}
	const deExercises = exerciseCount(source)
	const trExercises = exerciseCount(translated)
	if (deExercises !== trExercises) {
		diff.push(`exercise count: de ${deExercises}, translated ${trExercises}`)
	}
	const length = Math.max(source.steps.length, translated.steps.length)
	for (let i = 0; i < length; i++) {
		const de = source.steps[i]
		const tr = translated.steps[i]
		if (!tr) {
			diff.push(`${stepLabel(de, i)}: missing in translation`)
			continue
		}
		if (!de) {
			diff.push(`${stepLabel(tr, i)}: extra step, not in de`)
			continue
		}
		const a = stepShape(de)
		const b = stepShape(tr)
		if (a.type !== b.type || a.kind !== b.kind) {
			diff.push(`${stepLabel(de, i)}: translated has ${stepLabel(tr, i)}`)
			continue
		}
		for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
			if (a[key] !== b[key]) {
				diff.push(
					`${stepLabel(de, i)}: ${key} de ${JSON.stringify(a[key])}, translated ${JSON.stringify(b[key])}`
				)
			}
		}
	}
	return diff
}
