// CI check: every translated lesson must match its German source in structure
// (steps, answer keys, ...), via lessonParityDiff. Run: `yarn check:lessons`.
//
// Translated paths are discovered from `translatedPaths` in
// app/(dashboard)/tutorial/_content/index.ts, so new translations are covered
// without editing this file. TS/TSX is compiled by lesson_parity_hooks.mjs.
import { readFileSync } from "node:fs"
import { register } from "node:module"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
register("./lesson_parity_hooks.mjs", import.meta.url)

const tutorial = path.join(here, "..", "app", "(dashboard)", "tutorial")
const contentDir = path.join(tutorial, "_content")
const load = (file) => import(pathToFileURL(file).href)

/** `import("./<dir>/<locale>")` targets of the `<locale>: { ... }` block of translatedPaths. */
function discover(locale) {
	const src = readFileSync(path.join(contentDir, "index.ts"), "utf8")
	const block = src.match(/translatedPaths[^=]*=\s*\{([\s\S]*?)\n\}/)?.[1]
	const entry = block?.match(new RegExp(`\\b${locale}:\\s*\\{([\\s\\S]*?)\\n\\t\\}`))?.[1]
	if (!entry) throw new Error(`translatedPaths.${locale} not found in _content/index.ts`)
	return [...entry.matchAll(/import\("\.\/([^"]+)"\)/g)].map((m) => m[1])
}

const { lessonParityDiff } = await load(path.join(tutorial, "_engine", "lesson_parity.ts"))
const failures = []
let lessonCount = 0

for (const target of discover("en")) {
	const dir = target.split("/")[0]
	const label = `${dir}/${target.split("/")[1]}`
	try {
		const [tr, de] = await Promise.all([
			load(path.join(contentDir, target, "index.ts")),
			load(path.join(contentDir, dir, "index.ts")),
		])
		const ids = Object.keys(tr.lessons)
		if (ids.length === 0) throw new Error("translation exports no lessons")
		const bad = []
		for (const id of ids) {
			const source = de.lessons[id]
			const diff = source
				? lessonParityDiff(source, tr.lessons[id])
				: ["no German lesson with this id"]
			if (diff.length) bad.push(`  ${id}:\n${diff.map((d) => `    - ${d}`).join("\n")}`)
		}
		const missing = Object.keys(de.lessons).filter((id) => !(id in tr.lessons))
		if (missing.length) {
			console.warn(`warn ${label}: not translated (falls back to de): ${missing.join(", ")}`)
		}
		lessonCount += ids.length
		console.log(`${bad.length ? "FAIL" : "ok  "} ${label}: ${ids.length} lessons`)
		if (bad.length) failures.push(`${label}\n${bad.join("\n")}`)
	} catch (error) {
		console.log(`FAIL ${label}: could not load`)
		failures.push(`${label}\n  load failure: ${error?.stack ?? error}`)
	}
}

if (failures.length) {
	console.error(`\nLesson parity check failed:\n\n${failures.join("\n\n")}`)
	process.exit(1)
}
console.log(`\nAll ${lessonCount} translated lessons match their German source.`)
