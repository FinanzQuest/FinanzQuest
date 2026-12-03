import type { LessonDef } from "../../../_engine/types"
import { FeeDrag } from "../diagrams"

export const kostenVarianten: LessonDef = {
	id: "etfs.kosten-varianten",
	title: "Costs & variants",
	steps: [
		{
			type: "card",
			title: "The TER",
			body: "The total expense ratio (TER) is an ETF's ongoing annual cost as a percentage. It is deducted automatically from the price. For large world ETFs it is usually around 0.1 to 0.3% per year (as of 2025).",
		},
		{
			type: "card",
			title: "Small number, big effect",
			body: "Costs apply to your entire wealth every year, and therefore also to the compound interest. Test how much is missing after 30 years.",
			diagram: <FeeDrag />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A fund charges a TER of 1.5% per year. Roughly what percentage of the final value is lost after 30 years at a 6% return?",
				min: 0,
				max: 60,
				step: 1,
				correct: 35,
				tolerance: 5,
				unit: "%",
				explanation:
					"At 4.5% instead of 6%, your money grows to about 3.7 times instead of 5.7 times. That's a good third less.",
			},
		},
		{
			type: "card",
			title: "Tracking difference",
			body: "The tracking difference shows how far an ETF deviates from its index. It includes all effects, including the TER. It is the more honest measure of the real costs. Sometimes it is even better than the TER.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"The index returns 8.0%, the ETF 7.8%. What is the tracking difference?",
				options: [
					"0.2 percentage points",
					"7.8 percentage points",
					"8.0 percentage points",
					"15.8 percentage points",
				],
				correct: 0,
				explanation:
					"8.0% minus 7.8% gives a deviation of 0.2 percentage points.",
			},
		},
		{
			type: "card",
			title: "Accumulating or distributing",
			body: "A distributing ETF pays dividends out to you. An accumulating one automatically reinvests them. In the long run, accumulating is convenient because compound interest starts working immediately. There are differences in taxation.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "An accumulating ETF automatically reinvests dividends.",
				correct: true,
				explanation:
					"Accumulating means that income stays in the fund and is reinvested.",
			},
		},
		{
			type: "card",
			title: "Physical or synthetic",
			body: "A physical ETF buys the stocks of the index (all of them or a selection). A synthetic ETF uses a swap agreement with a bank. This adds counterparty risk. For getting started, physical ETFs are easy to understand.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term to its description.",
				pairs: [
					{ left: "TER", right: "Ongoing annual costs" },
					{ left: "Accumulating", right: "Income is reinvested" },
					{ left: "Distributing", right: "Income is paid out" },
					{ left: "Synthetic", right: "Replication via a swap" },
				],
				explanation:
					"You'll come across these four terms in every ETF comparison.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Sort the funds by their costs, lowest first (typical).",
				items: [
					"World ETF (0.2%)",
					"Thematic ETF (0.5%)",
					"Actively managed fund (1.5%)",
					"Fund with a front-end load (1.5% + 5%)",
				],
				explanation:
					"Passive standard ETFs are usually the cheapest. Active funds and sales charges cost much more.",
			},
		},
	],
}
