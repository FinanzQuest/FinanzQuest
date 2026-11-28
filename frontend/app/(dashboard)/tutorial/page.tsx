import { connection } from "next/server"
import { Suspense } from "react"
import { NoiseBackground } from "@/components/noise_background"
import { paths } from "./_engine/catalog"
import { getProgress } from "./_engine/progress"
import { SkillTree } from "./_engine/skill_tree"
import { getAllLessonStates, getPathState } from "./_engine/unlock"

export default function Page() {
	return (
		<main className="relative h-full w-full">
			<NoiseBackground dim />
			<div className="relative h-full w-full overflow-y-auto">
				<Suspense>
					<Overview />
				</Suspense>
			</div>
		</main>
	)
}

async function Overview() {
	// per user: the auth client reads the clock before the cookies
	await connection()
	const progress = await getProgress()
	const pathStates = Object.fromEntries(
		paths.map(p => [p.id, getPathState(p, progress)])
	)
	return (
		<SkillTree
			paths={paths}
			pathStates={pathStates}
			lessonStates={getAllLessonStates(progress)}
			progress={progress}
		/>
	)
}
