// Node module-loader hooks for check_lesson_parity.mjs: resolve "@/" (tsconfig
// paths) and extensionless imports, ignore CSS, and compile TS/TSX with swc.
// swc comes from @swc/core, already installed via next-intl (no new dependency).
import { existsSync, readFileSync, statSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const swc = createRequire(path.join(root, "package.json"))("@swc/core")
const suffixes = [".ts", ".tsx", "/index.ts", "/index.tsx"]

function tryFile(base) {
	if (existsSync(base) && statSync(base).isFile()) return base
	return suffixes.map((s) => base + s).find((f) => existsSync(f))
}

export async function resolve(specifier, context, next) {
	if (specifier.endsWith(".css")) {
		return { url: "data:text/javascript,", shortCircuit: true }
	}
	let base
	if (specifier.startsWith("@/")) base = path.join(root, specifier.slice(2))
	else if (
		(specifier.startsWith("./") || specifier.startsWith("../")) &&
		context.parentURL?.startsWith("file:")
	) {
		base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier)
	}
	const file = base && tryFile(base)
	if (file) return { url: pathToFileURL(file).href, shortCircuit: true }
	return next(specifier, context)
}

export async function load(url, context, next) {
	if (url.startsWith("file:") && /\.tsx?$/.test(url) && !url.includes("/node_modules/")) {
		const filename = fileURLToPath(url)
		const { code } = swc.transformSync(readFileSync(filename, "utf8"), {
			filename,
			jsc: {
				parser: { syntax: "typescript", tsx: filename.endsWith(".tsx") },
				target: "es2022",
				transform: { react: { runtime: "automatic" } },
			},
			module: { type: "es6" },
		})
		return { format: "module", source: code, shortCircuit: true }
	}
	return next(url, context)
}
