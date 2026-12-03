import type { LessonDef } from "../../../_engine/types"

export const checkpoint: LessonDef = {
	id: "psychologie.checkpoint",
	title: "Psychology checkpoint",
	steps: [
		{
			type: "card",
			title: "Show what you've learned",
			body: "Ten questions on crashes, behavior, savings plans and rebalancing. Take your time and think back to the simulation.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"What is usually the best reaction to a crash for long-term investors?",
				options: [
					"Sell everything immediately",
					"Review your plan and stay calm",
					"Buy more on credit",
					"Stop looking at your portfolio and delete it",
				],
				correct: 1,
				explanation: "A plan protects you from decisions driven by fear.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "A paper loss only becomes final when you sell.",
				correct: true,
				explanation: "Until you sell, it is only a paper loss.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"An index falls by 50 percent. How many percent does it need to rise afterwards to get back to its old high?",
				min: 0,
				max: 200,
				step: 10,
				correct: 100,
				tolerance: 10,
				unit: "%",
				explanation: "Going from 50 back to 100 is a doubling.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each crisis to its year.",
				pairs: [
					{ left: "Dot-com bubble", right: "2000 to 2003" },
					{ left: "Financial crisis", right: "2007 to 2009" },
					{ left: "Covid crash", right: "2020" },
					{ left: "Rate hikes", right: "2022" },
				],
				explanation:
					"Each crisis had different causes, but in the end the market recovered.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"What is the name of the effect that makes losses feel stronger than equal-sized gains?",
				options: ["Herd behavior", "Loss aversion", "Cost averaging", "Drift"],
				correct: 1,
				explanation: "Loss aversion drives many people to panic selling.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"The best days on the stock market often come shortly after the worst ones.",
				correct: true,
				explanation:
					"If you bail out during a crash, you can easily miss those days.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Sort these investing habits from helpful to risky: plan with target allocations, review once a year, only read the news, buy on rumors.",
				items: [
					"Plan with target allocations",
					"Review once a year",
					"Only read the news",
					"Buy on rumors",
				],
				explanation: "The more decisions are driven by mood, the riskier.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"The cost-averaging effect always makes a savings plan more profitable than a lump-sum investment.",
				correct: false,
				explanation: "In rising markets, the lump sum usually comes out ahead.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is rebalancing for?",
				options: [
					"To guarantee a higher return",
					"To keep your desired level of risk",
					"To avoid taxes",
					"To increase costs",
				],
				correct: 1,
				explanation:
					"Rebalancing restores your target allocation; it does not guarantee a return.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Your 70/30 portfolio drifts to 80 percent stocks. What percentage of the portfolio do you need to shift to get back to 70/30?",
				min: 0,
				max: 30,
				step: 1,
				correct: 10,
				tolerance: 1,
				unit: "%",
				explanation:
					"10 percent of the portfolio value moves from stocks to bonds.",
			},
		},
	],
}
