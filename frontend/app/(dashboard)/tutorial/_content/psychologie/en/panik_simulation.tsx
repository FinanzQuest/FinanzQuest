import type { LessonDef } from "../../../_engine/types"
import { PanicGame } from "../panic_game"

export const panikSimulation: LessonDef = {
	id: "psychologie.panik-simulation",
	title: "Panic simulation",
	steps: [
		{
			type: "card",
			title: "Test your nerves",
			body: "In a moment, a crash plays out month by month, similar to 2008. You have invested €10,000 of virtual money. You can sell at any time. Afterwards, we compare with holding on.",
		},
		{
			type: "card",
			title: "The simulation",
			body: "Start it and decide for yourself. There is no right or wrong, only an insight at the end.",
			diagram: <PanicGame />,
		},
		{
			type: "card",
			title: "Loss aversion",
			body: "Losses feel about twice as bad as equal gains feel good. That is why we want out at the bottom, to make the pain stop. And that is exactly what turns a paper loss into a real loss.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What does loss aversion mean?",
				options: [
					"Losses weigh heavier emotionally than equal-sized gains",
					"You avoid investing altogether",
					"You only buy stocks that have already fallen",
					"Losses are forbidden on the stock market",
				],
				correct: 0,
				explanation:
					"Loss aversion is a well-documented effect in behavioral economics.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "A price loss is only final once you sell.",
				correct: true,
				explanation:
					"Until then, it is a paper loss. If you sell at the bottom, you make it final and miss the recovery.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Put the typical panic sequence in the right order.",
				items: [
					"Prices fall sharply",
					"Headlines and fear grow",
					"Many sell at the bottom",
					"The market recovers without them",
				],
				explanation:
					"If you sell out of fear at the bottom, you often get back in only at higher prices.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each feeling to a sensible reaction.",
				pairs: [
					{
						left: "Fear in a crash",
						right: "Reread your earlier plan, don't sell",
					},
					{
						left: "Greed in a boom",
						right: "Check your allocation, don't buy more out of FOMO",
					},
					{
						left: "Uncertainty",
						right: "Remind yourself of your long-term goal",
					},
				],
				explanation:
					"A written plan helps you separate decisions from emotions.",
			},
		},
	],
}
