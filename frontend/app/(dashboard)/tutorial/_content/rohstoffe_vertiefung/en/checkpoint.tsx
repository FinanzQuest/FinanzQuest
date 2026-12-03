import type { LessonDef } from "../../../_engine/types"

export const checkpoint: LessonDef = {
	id: "rohstoffe-vertiefung.checkpoint",
	title: "Commodities deep dive checkpoint",
	steps: [
		{
			type: "card",
			title: "Show what you've learned",
			body: "Six questions on the role of commodities in a portfolio, futures and contango. This is education, not investment advice.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Why are commodities sometimes added to a portfolio?",
				options: [
					"Because they are guaranteed to make a profit",
					"Because they often respond to different influences than stocks",
					"Because they pay dividends",
					"Because the law requires it",
				],
				correct: 1,
				explanation:
					"The possible benefit lies in their different price behavior.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Your portfolio is worth €5,000, with 10% in commodities. How many euros is that?",
				min: 0,
				max: 1000,
				step: 50,
				correct: 500,
				tolerance: 0,
				unit: "€",
				explanation: "10% of €5,000 is €500.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term.",
				pairs: [
					{ left: "Contango", right: "Later future is more expensive" },
					{ left: "Backwardation", right: "Later future is cheaper" },
					{ left: "Roll", right: "Switching to the next contract" },
				],
				explanation:
					"These terms describe the futures curve and the switch between contracts.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "In contango, the roll tends to cost return.",
				correct: true,
				explanation: "The new contract is more expensive than the one sold.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Why can a futures-based ETF deviate from the spot price?",
				options: [
					"Because of roll costs and fees",
					"Because spot prices are made up",
					"Because it pays dividends",
					"It can't, it tracks exactly",
				],
				correct: 0,
				explanation: "Roll costs and fees add up over time.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "Commodities pay dividends like stocks.",
				correct: false,
				explanation: "Commodities only earn a return through price changes.",
			},
		},
	],
}
