import type { LessonDef } from "../../../_engine/types"

export const checkpoint: LessonDef = {
	id: "rohstoffe.checkpoint",
	title: "Commodities checkpoint",
	steps: [
		{
			type: "card",
			title: "Show what you've learned",
			body: "Eight questions on types of commodities, gold and price drivers. This is education, not investment advice.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each commodity to its group.",
				pairs: [
					{ left: "Natural gas", right: "Energy" },
					{ left: "Silver", right: "Metals" },
					{ left: "Coffee", right: "Agricultural" },
				],
				explanation:
					"Energy, metals and agricultural commodities are the three big groups.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is the spot price?",
				options: [
					"Price for delivery at a later date",
					"Price for immediate delivery",
					"The price of a stock",
					"A guaranteed minimum price",
				],
				correct: 1,
				explanation: "Spot means immediate, as opposed to a futures contract.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "Gold pays regular interest.",
				correct: false,
				explanation: "Gold provides no ongoing income, only price changes.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Which statement about gold in crises is true?",
				options: [
					"It rises in every crisis",
					"It has helped in some crises, but it is no guarantee",
					"It falls in every crisis",
					"It is completely free of fluctuations",
				],
				correct: 1,
				explanation: "The effect differs from crisis to crisis.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A commodity falls from €80 to €60. What percentage is the loss?",
				min: 0,
				max: 100,
				step: 5,
				correct: 25,
				tolerance: 0,
				unit: "%",
				explanation: "€20 of €80 is 25%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question:
					"Which influence is especially important for which commodity?",
				pairs: [
					{ left: "Wheat", right: "Weather and harvest" },
					{ left: "Crude oil", right: "Output levels, e.g. from OPEC" },
					{ left: "Copper", right: "Industrial demand" },
				],
				explanation: "The main drivers differ from commodity to commodity.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Put a typical commodity cycle in order.",
				items: [
					"Price rises due to scarcity",
					"New production becomes worthwhile",
					"Supply grows",
					"Price falls",
				],
				explanation:
					"High prices attract supply, which later pushes the price down again.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "Commodity prices can be predicted reliably.",
				correct: false,
				explanation:
					"Weather, politics and the economy act together and are hard to predict.",
			},
		},
	],
}
