import type { LessonDef } from "../../../_engine/types"
import { CrashTimeline } from "../crash_timeline"

export const crashs: LessonDef = {
	id: "psychologie.crashs",
	title: "Understanding crashes",
	steps: [
		{
			type: "card",
			title: "Crashes are part of the deal",
			body: "Stock markets fall sharply again and again. That is not a bug in the system, but the price of the higher return. If you buy stocks, you have to be able to live with swings.",
		},
		{
			type: "card",
			title: "Five crashes at a glance",
			body: "Tap the crises. You'll see how deep a world index fell and how long it took to get back to its old high.",
			diagram: <CrashTimeline />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"How far did a global stock index fall from peak to trough in the 2007 to 2009 financial crisis (approx.)?",
				min: 0,
				max: 80,
				step: 5,
				correct: 55,
				tolerance: 10,
				unit: "%",
				explanation:
					"About 57 percent. €10,000 temporarily became roughly €4,300.",
			},
		},
		{
			type: "card",
			title: "Recovery takes time",
			body: "After a 50 percent crash, you need +100 percent to break even. That is why recovery after the dot-com bubble and the financial crisis took years. The Covid crash, by contrast, was made up within a few months.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"An index falls by 50 percent. How much does it have to rise to get back to its old level?",
				options: ["+50 percent", "+75 percent", "+100 percent", "+150 percent"],
				correct: 2,
				explanation:
					"100 becomes 50. Going from 50 to 100 is a doubling, so +100 percent.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Sort the crises by the depth of the decline (approx.), from the largest to the smallest.",
				items: [
					"Financial crisis 2008",
					"Dot-com 2000",
					"Covid 2020",
					"Rate hikes 2022",
					"Euro crisis 2011",
				],
				explanation:
					"Approx. -57, -49, -34, -26 and -19 percent. These are rounded approximations.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"After every crash, the index later reached a new all-time high.",
				correct: true,
				explanation:
					"So far, yes, for broadly diversified world indices. But it can take years. That is no guarantee for the future.",
			},
		},
	],
}
