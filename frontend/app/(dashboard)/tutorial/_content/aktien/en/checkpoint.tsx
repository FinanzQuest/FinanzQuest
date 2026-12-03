import type { LessonDef, Step } from "../../../_engine/types"

const ex = (
	exercise: Extract<Step, { type: "exercise" }>["exercise"]
): Step => ({
	type: "exercise",
	exercise,
})

export const checkpoint: LessonDef = {
	id: "aktien.checkpoint",
	title: "Stocks checkpoint",
	steps: [
		{
			type: "card",
			title: "Your stocks checkpoint",
			body: "Ten questions on everything you have learned about key figures, risk and charts. You need at least 70% to pass.",
		},
		ex({
			kind: "mc",
			question:
				"The price is €20 and there are 500 million shares. What is the market value?",
			options: ["€1 billion", "€10 billion", "€25 million", "€100 billion"],
			correct: 1,
			explanation: "€20 × 500 million = €10 billion.",
		}),
		ex({
			kind: "slider",
			question:
				"Revenue €400 million, profit €48 million. What is the profit margin?",
			min: 0,
			max: 30,
			step: 1,
			correct: 12,
			tolerance: 1,
			unit: "%",
			explanation: "48 ÷ 400 = 0.12, which is 12%.",
		}),
		ex({
			kind: "true_false",
			statement:
				"Revenue growth compares revenue with the same quarter of the previous year.",
			correct: true,
			explanation: "That way seasonal swings are filtered out.",
		}),
		ex({
			kind: "slider",
			question: "Price €90, earnings per share €6. What is the P/E ratio?",
			min: 0,
			max: 40,
			step: 1,
			correct: 15,
			tolerance: 1,
			explanation: "90 ÷ 6 = 15.",
		}),
		ex({
			kind: "mc",
			question:
				"Why should you only compare the P/E ratio within one industry?",
			options: [
				"Because industries have different typical P/E ratios",
				"Because the P/E ratio only applies in one industry",
				"Because banks have no P/E ratio",
				"Because the P/E ratio changes daily",
			],
			correct: 0,
			explanation:
				"Growth industries typically have higher P/E ratios than, for example, utilities.",
		}),
		ex({
			kind: "true_false",
			statement: "A dividend yield of 15% is always a good sign.",
			correct: false,
			explanation: "Often the price has fallen and the dividend is at risk.",
		}),
		ex({
			kind: "match",
			question: "Match them up.",
			pairs: [
				{ left: "Volatility", right: "Size of the swings" },
				{ left: "Beta", right: "Swings relative to the market" },
				{ left: "52-week range", right: "Yearly low and yearly high" },
				{ left: "P/B", right: "Price to equity" },
			],
			explanation: "These are the key figures on a stock's page.",
		}),
		ex({
			kind: "slider",
			question:
				"Beta 0.8, the market rises by 10%. By roughly what percentage does the stock rise?",
			min: 0,
			max: 20,
			step: 1,
			correct: 8,
			tolerance: 1,
			unit: "%",
			explanation: "10% × 0.8 = 8%.",
		}),
		ex({
			kind: "order",
			question: "Sort by volatility, from low to high.",
			items: [
				"Government bond ETF",
				"World ETF",
				"Single stock of a corporation",
				"Small biotech stock",
			],
			explanation: "More diversification dampens the swings.",
		}),
		ex({
			kind: "mc",
			question: "What does the 200-day average show in the chart?",
			options: [
				"The highest price of the last 200 days",
				"The average of the last 200 closing prices",
				"The dividend of the last 200 days",
				"The price 200 days ago",
			],
			correct: 1,
			explanation: "It is a moving average and shows the long-term trend.",
		}),
	],
}
