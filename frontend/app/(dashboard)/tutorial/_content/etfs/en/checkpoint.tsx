import type { LessonDef } from "../../../_engine/types"

export const checkpoint: LessonDef = {
	id: "etfs.checkpoint",
	title: "ETFs checkpoint",
	steps: [
		{
			type: "card",
			title: "ETFs checkpoint",
			body: "Ten questions on indices, countries, sectors and costs. You need a good score to pass the checkpoint. Take your time.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What does an ETF track?",
				options: [
					"A fund manager's opinion",
					"An index",
					"Just a single stock",
					"The gold price",
				],
				correct: 1,
				explanation: "An index ETF replicates an index as closely as possible.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"In a market-cap-weighted index, large companies have more weight than small ones.",
				correct: true,
				explanation: "The weight depends on the market value.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A company has a 20% weight in the index and falls by 10%. By how many percent does the index fall as a result?",
				min: 0,
				max: 10,
				step: 0.5,
				correct: 2,
				tolerance: 0.5,
				unit: "%",
				explanation: "20% times 10% gives 2%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each index to its description.",
				pairs: [
					{ left: "S&P 500", right: "About 500 large US companies" },
					{ left: "MSCI World", right: "Developed markets worldwide" },
					{ left: "MSCI EM", right: "Emerging markets" },
					{
						left: "FTSE All-World",
						right: "Developed and emerging markets",
					},
				],
				explanation:
					"The indices differ mainly in regions and number of companies.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Which country has by far the largest weight in the MSCI World?",
				options: ["Germany", "Japan", "USA", "France"],
				correct: 2,
				explanation: "The USA makes up about 70% (as of early 2025).",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Someone who invests heavily in stocks from their own country shows a home bias.",
				correct: true,
				explanation:
					"Home bias means holding a disproportionate amount of domestic stocks in your portfolio.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Sort by number of countries in the index, fewest first.",
				items: [
					"S&P 500",
					"MSCI World",
					"MSCI Emerging Markets",
					"FTSE All-World",
				],
				explanation: "One country, 23, 24 and just under 50 countries.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What does the tracking difference describe?",
				options: [
					"The deviation of the ETF's return from the index",
					"The difference between two trading venues",
					"The size of the dividend",
					"The number of positions",
				],
				correct: 0,
				explanation: "It shows how closely the ETF actually follows its index.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"An accumulating ETF pays the dividends out to your account.",
				correct: false,
				explanation:
					"That's what a distributing ETF does. An accumulating one reinvests them.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A world ETF has a TER of 0.2%. How many euros in costs is that per year on a €10,000 investment?",
				min: 0,
				max: 100,
				step: 1,
				correct: 20,
				tolerance: 2,
				unit: "€",
				explanation: "0.2% of €10,000 is €20.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each replication method.",
				pairs: [
					{ left: "Physical", right: "The ETF buys the stocks" },
					{ left: "Synthetic", right: "The ETF uses a swap" },
				],
				explanation: "Synthetic ETFs add counterparty risk.",
			},
		},
	],
}
