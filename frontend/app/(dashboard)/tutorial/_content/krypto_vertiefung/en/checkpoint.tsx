import type { LessonDef } from "../../../_engine/types"

export const checkpoint: LessonDef = {
	id: "krypto-vertiefung.checkpoint",
	title: "Advanced crypto checkpoint",
	steps: [
		{
			type: "card",
			title: "Show what you've learned",
			body: "Six questions on portfolio role and blockchain technology. This is education, not investment advice.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Which role fits crypto in the core-satellite model?",
				options: [
					"The core",
					"A small satellite, if at all",
					"The emergency fund",
					"A replacement for bonds",
				],
				correct: 1,
				explanation:
					"Because of the price swings, only a small share fits, if any.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Your portfolio is worth €20,000, and 5% of it is in a coin that falls by 80%. How many euros do you lose?",
				min: 0,
				max: 1500,
				step: 50,
				correct: 800,
				tolerance: 0,
				unit: "€",
				explanation: "5% of €20,000 is €1,000, and 80% of that is €800.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Lots of different coins reliably protect you from crypto crises.",
				correct: false,
				explanation:
					"Crypto assets often fall together, so the diversification effect is limited.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Why does changing an old block invalidate the chain?",
				options: [
					"Because blocks get deleted",
					"Because every block contains the hash of its predecessor",
					"Because miners forbid it",
					"Because blocks are encrypted",
				],
				correct: 1,
				explanation:
					"The changed hash no longer matches the reference in the next block.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term to its description.",
				pairs: [
					{
						left: "Private key",
						right: "Authorizes spending, keep it secret",
					},
					{ left: "Address", right: "Can be shared to receive coins" },
					{
						left: "Proof of work",
						right: "Computing effort secures the network",
					},
				],
				explanation:
					"Keys, addresses and consensus methods each have a different job.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Confirmed blockchain transactions usually can't be reversed.",
				correct: true,
				explanation: "There is no central body that handles chargebacks.",
			},
		},
	],
}
