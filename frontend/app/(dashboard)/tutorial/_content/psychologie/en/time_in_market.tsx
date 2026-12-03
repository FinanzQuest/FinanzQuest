import type { LessonDef } from "../../../_engine/types"
import { MissingBestDays } from "../diagrams"

export const timeInMarket: LessonDef = {
	id: "psychologie.time-in-market",
	title: "Time in the market",
	steps: [
		{
			type: "card",
			title: "Timing is a myth",
			body: "Even professionals can't consistently predict the perfect entry and exit. What matters more than the right moment is how long you stay invested.",
		},
		{
			type: "card",
			title: "Missing the best days",
			body: "The best days on the stock market often sit right next to the worst ones, in the middle of the crisis. If you get out of fear, you can easily miss them and lose a large part of the return.",
			diagram: <MissingBestDays />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"The best days on the stock market mostly come during calm upswings.",
				correct: false,
				explanation:
					"They often occur in turbulent times, shortly after the worst days.",
			},
		},
		{
			type: "card",
			title: "FOMO and herd behavior",
			body: "FOMO means fear of missing out. When prices rise, many buy in out of envy. When they fall, everyone sells at once. The herd often buys high and sells low.",
		},
		{
			type: "card",
			title: "Confirmation bias",
			body: "We look for information that supports our opinion and ignore what contradicts it. If you love a stock, you only read the good news. Deliberately ask yourself: what would speak against my decision?",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each thinking error to its description.",
				pairs: [
					{ left: "FOMO", right: "Fear of missing out on a rise" },
					{
						left: "Herd behavior",
						right: "Doing what everyone else does",
					},
					{
						left: "Confirmation bias",
						right: "Only fitting information gets noticed",
					},
					{
						left: "Loss aversion",
						right: "Losses hurt more than gains",
					},
				],
				explanation:
					"All four effects often lead to poor investment decisions.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"A stock has doubled in three months and everyone is talking about it. What is the most sensible thought?",
				options: [
					"Buy quickly, or the train will have left",
					"Am I sticking to my plan and my diversification?",
					"Sell everything I have and reallocate",
					"Buy more on credit",
				],
				correct: 1,
				explanation:
					"A plan protects you from FOMO. Jumping into hypes late often ends in losses.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Roughly how many percent per year did the world index return on average over the long term if you stayed invested throughout (approx.)?",
				min: 0,
				max: 15,
				step: 1,
				correct: 7,
				tolerance: 2,
				unit: "%",
				explanation:
					"Historically roughly 7 to 8 percent before inflation. That is not a guarantee.",
			},
		},
	],
}
