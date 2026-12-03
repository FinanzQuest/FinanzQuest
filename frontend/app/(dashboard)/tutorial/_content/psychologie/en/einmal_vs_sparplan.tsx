import type { LessonDef } from "../../../_engine/types"
import { LumpVsSparplan } from "../diagrams"

export const einmalVsSparplan: LessonDef = {
	id: "psychologie.einmal-vs-sparplan",
	title: "Lump sum vs. savings plan",
	steps: [
		{
			type: "card",
			title: "Two ways",
			body: "Lump sum: you invest a whole amount right away. Savings plan: you invest a fixed amount every month. Usually your income decides, because if you only save monthly, you have no other choice.",
		},
		{
			type: "card",
			title: "Compare the scenarios",
			body: "Switch the price path. Both invest €12,000 in total, but at different times.",
			diagram: <LumpVsSparplan />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"In which scenario did the savings plan come out better in comparison?",
				options: [
					"Prices rise steadily",
					"Crash, then recovery",
					"There is no difference",
					"Only if the index never falls",
				],
				correct: 1,
				explanation:
					"In a crash, the savings plan buys many shares cheaply. The lump sum takes the full hit from the peak.",
			},
		},
		{
			type: "card",
			title: "The cost-averaging myth",
			body: "The cost-averaging effect means you buy more shares when prices are low. That is true, but it is not a free advantage. The average price is just a calculation result, not a discount on your return.",
		},
		{
			type: "card",
			title: "An honest look",
			body: "Because markets rise on average, the lump sum has historically come out ahead in about two out of three cases (e.g. a Vanguard study). But the savings plan lowers the risk of investing everything at the worst possible moment, and it eases the mind.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"The cost-averaging effect guarantees that a savings plan beats a lump-sum investment.",
				correct: false,
				explanation:
					"It guarantees nothing. In rising markets the lump sum usually wins, because the money starts working earlier.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Roughly how often has the lump sum historically beaten a gradual entry (approx.)?",
				min: 0,
				max: 100,
				step: 5,
				correct: 67,
				tolerance: 10,
				unit: "%",
				explanation:
					"In about two thirds of the periods, depending on the market and the study.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each advantage to the approach.",
				pairs: [
					{ left: "Lump sum", right: "Money is fully invested right away" },
					{ left: "Savings plan", right: "Less risk of hitting a peak" },
					{ left: "Savings plan", right: "Fits monthly income" },
				],
				explanation:
					"Both ways make sense. What matters is to invest at all, and to keep at it.",
			},
		},
	],
}
