import type { LessonDef } from "../../../_engine/types"
import { HBars, IndexBuilder } from "../diagrams"

export const indexBauen: LessonDef = {
	id: "etfs.index-bauen",
	title: "Building an index",
	steps: [
		{
			type: "card",
			title: "What is an index?",
			body: "An index is a basket of stocks shown as a single number. If the stocks in the basket rise on average, the index rises. You can't buy an index itself. An ETF tracks it.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"You can buy an index like the MSCI World directly on the stock exchange.",
				correct: false,
				explanation:
					"An index is just a calculation rule. What you can buy is an ETF that tracks the index.",
			},
		},
		{
			type: "card",
			title: "Weighting by market capitalization",
			body: "Market capitalization is the share price times the number of shares, in other words a company's market value. In most indices, a large company counts for more than a small one. When it gains, it moves the index a lot.",
			diagram: (
				<HBars
					data={[
						{ name: "Alpha", value: 50 },
						{ name: "Beta", value: 30 },
						{ name: "Gamma", value: 15 },
						{ name: "Delta", value: 5 },
					]}
					note="Example with four fictional companies and their share of the index in %."
				/>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What does market capitalization mean?",
				options: [
					"A company's profit per year",
					"Share price times number of shares",
					"The number of employees",
					"Revenue in the last quarter",
				],
				correct: 1,
				explanation:
					"Market capitalization = price times number of shares, the market value of the company.",
			},
		},
		{
			type: "card",
			title: "Equal weighting as the counterpart",
			body: "With equal weighting, every company counts the same, no matter how big it is. Small companies then have more influence. The downside is that the index has to be rebalanced often, which causes costs.",
		},
		{
			type: "card",
			title: "Try it out",
			body: "Change the prices of the four companies with the sliders. Compare how strongly the market-cap-weighted and the equal-weighted index react.",
			diagram: <IndexBuilder />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"In a market-cap-weighted index, Alpha has a 50% weight and rises by 10%, while all the others stay the same. By how many percent does the index rise?",
				min: 0,
				max: 10,
				step: 0.5,
				correct: 5,
				tolerance: 0.5,
				unit: "%",
				explanation:
					"50% times 10% gives 5%. The weight determines the influence.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Sort by weight in the market-cap-weighted index, largest first.",
				items: [
					"Company with €500 billion market value",
					"Company with €300 billion market value",
					"Company with €150 billion market value",
					"Company with €50 billion market value",
				],
				explanation: "The higher the market value, the larger the weight.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each method to the right description.",
				pairs: [
					{
						left: "Market capitalization",
						right: "Large companies count for more",
					},
					{ left: "Equal weighting", right: "Every company counts the same" },
					{ left: "Index", right: "Calculation rule for a basket of stocks" },
				],
				explanation:
					"Both weightings are rules within an index. The ETF puts them into practice.",
			},
		},
	],
}
