import type { LessonDef } from "../../../_engine/types"
import { RebalanceDemo } from "../diagrams"

export const rebalancing: LessonDef = {
	id: "psychologie.rebalancing",
	title: "Rebalancing",
	steps: [
		{
			type: "card",
			title: "Your allocation drifts",
			body: "You start with 70 percent stocks and 30 percent bonds. If stocks rise faster, their share grows on its own, and so does your risk. This is called drift.",
		},
		{
			type: "card",
			title: "Try it out",
			body: "Move the stock return and watch the share. Then restore 70/30 with one click.",
			diagram: <RebalanceDemo />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Stocks rise sharply, bonds barely move. What happens to your stock share?",
				options: [
					"It falls",
					"It stays the same",
					"It rises",
					"It becomes random",
				],
				correct: 2,
				explanation:
					"The share of the asset that grew more gets bigger, and the portfolio becomes riskier.",
			},
		},
		{
			type: "card",
			title: "How to rebalance?",
			body: "You sell what has grown too large and buy what has become too small. Or you direct new savings into the underweight part. That is cheaper, because it usually triggers no sales and no taxes.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Put the rebalancing steps in the right order.",
				items: [
					"Set target allocations (e.g. 70/30)",
					"Check current allocations",
					"Determine the deviation",
					"Sell the overweight, buy the underweight",
				],
				explanation:
					"First the target, then measure, then adjust. Once a year is usually enough.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A 70/30 portfolio worth €10,000: stocks grow to €9,100, bonds stay at €3,000. What is the stock share now (approx.)?",
				min: 50,
				max: 90,
				step: 1,
				correct: 75,
				tolerance: 2,
				unit: "%",
				explanation: "9,100 / 12,100 is about 75 percent; the target was 70.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Rebalancing forces you to sell some winners and buy more of the losers.",
				correct: true,
				explanation: "That feels unnatural, but it keeps your risk constant.",
			},
		},
	],
}
