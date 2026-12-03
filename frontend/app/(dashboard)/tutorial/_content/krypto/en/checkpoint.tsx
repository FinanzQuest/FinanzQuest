import type { LessonDef } from "../../../_engine/types"

export const checkpoint: LessonDef = {
	id: "krypto.checkpoint",
	title: "Crypto checkpoint",
	steps: [
		{
			type: "card",
			title: "Show what you have learned",
			body: "Eight questions on the basics, price swings and risks. This is education, not investment advice.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is the blockchain?",
				options: [
					"A bank for cryptocurrencies",
					"A shared, linked list of transactions",
					"A password for wallets",
					"An exchange",
				],
				correct: 1,
				explanation:
					"Many computers keep the same chain of blocks, which hold the transactions.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "Cryptocurrencies are traded only on business days.",
				correct: false,
				explanation: "Trading runs around the clock, every day.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question: "A coin falls from €200 to €50. What percentage is the loss?",
				min: 0,
				max: 100,
				step: 5,
				correct: 75,
				tolerance: 0,
				unit: "%",
				explanation: "€150 of €200 is 75%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"You lose 75%. How much gain do you need to get back to even?",
				options: ["75%", "100%", "200%", "300%"],
				correct: 3,
				explanation:
					"From 25 you have to get back to 100, so you have to quadruple it: a 300% gain.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Which investment has which source of returns?",
				pairs: [
					{ left: "Stock", right: "Dividends and profits" },
					{ left: "Bond", right: "Interest" },
					{ left: "Bitcoin", right: "Price change only" },
				],
				explanation:
					"Cryptocurrencies pay no ongoing income. Returns come only from price changes.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is a rug pull?",
				options: [
					"A price rise due to good news",
					"A coin's creators sell their holdings and disappear",
					"A tax on crypto gains",
					"A wallet update",
				],
				correct: 1,
				explanation:
					"In a rug pull, the price and the project collapse because the creators cash out.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Crypto holdings are usually protected by a statutory deposit guarantee.",
				correct: false,
				explanation:
					"Unlike bank deposits, there is usually no statutory deposit guarantee for them.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "When is a crypto investment justifiable at all?",
				options: [
					"If you take out a loan for it",
					"If you could handle a total loss",
					"If the price has just risen sharply",
					"If friends recommend it",
				],
				correct: 1,
				explanation:
					"Only money whose loss does not endanger your life plans is an option.",
			},
		},
	],
}
