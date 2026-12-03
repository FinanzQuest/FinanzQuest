import type { LessonDef } from "../../../_engine/types"
import { MarginExplorer } from "../diagrams"

export const unternehmenBewerten: LessonDef = {
	id: "aktien.unternehmen-bewerten",
	title: "Valuing a company",
	steps: [
		{
			type: "card",
			title: "What is a stock?",
			body: "A stock is a small share of a company. If you hold stocks, you own a tiny piece of the business and take part in its profits and price changes. On the stock exchange, supply and demand set the price.",
		},
		{
			type: "card",
			title: "Market value",
			body: "Market value (market capitalization) is the price of the whole company on the stock exchange: price times the number of shares. It tells you how big a company is, not whether it is good or expensive.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"A stock costs €50 and there are 2 billion shares. What is the market value?",
				options: ["€52 billion", "€100 billion", "€25 billion", "€1 billion"],
				correct: 1,
				explanation: "€50 × 2 billion shares = €100 billion.",
			},
		},
		{
			type: "card",
			title: "Revenue",
			body: "Revenue (trailing 12 months) is everything a company takes in from sales over a year. Wages, materials, rent and taxes still have to be paid out of it. So revenue is not profit.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A high market value means the company also makes a high profit.",
				correct: false,
				explanation:
					"Market value only shows how much investors pay in total. A company can have a large valuation and still make hardly any profit.",
			},
		},
		{
			type: "card",
			title: "Revenue growth",
			body: "Revenue growth compares revenue with the same quarter a year earlier. If it rises, the company is winning customers or raising prices. Fast growth is attractive, but it rarely lasts forever.",
		},
		{
			type: "card",
			title: "Profit margin",
			body: "The profit margin shows how much of revenue is left over as profit: profit divided by revenue. Try it out. With the same revenue, the company with the higher margin is more efficient.",
			diagram: <MarginExplorer />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A company has €200 million in revenue and €30 million in profit. What is the profit margin?",
				min: 0,
				max: 50,
				step: 1,
				correct: 15,
				tolerance: 1,
				unit: "%",
				explanation: "30 ÷ 200 = 0.15, which is 15%.",
			},
		},
		{
			type: "card",
			title: "Looking at it all together",
			body: "No single metric is enough. A company with growing revenue and a stable margin is usually healthier than one whose revenue grows while its profit shrinks. It is best to compare companies in the same industry.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Put the path from revenue to profit margin in order.",
				items: [
					"The company takes in revenue",
					"Costs and taxes are deducted",
					"The profit is what is left",
					"Profit divided by revenue gives the margin",
				],
				explanation:
					"First the money comes in, then the costs go out, and what remains is compared with revenue.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each metric to its meaning.",
				pairs: [
					{ left: "Market value", right: "Price × number of shares" },
					{ left: "Revenue", right: "Income from sales" },
					{
						left: "Revenue growth",
						right: "Change vs. the same quarter last year",
					},
					{ left: "Profit margin", right: "Profit per euro of revenue" },
				],
				explanation:
					"These are the metrics you will also find on a stock's page in the app.",
			},
		},
	],
}
