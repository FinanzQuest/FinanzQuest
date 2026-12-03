import type { LessonDef } from "../../../_engine/types"
import { KgvCalculator } from "../diagrams"

export const kgvKbvDividende: LessonDef = {
	id: "aktien.kgv-kbv-dividende",
	title: "P/E, P/B & dividends",
	steps: [
		{
			type: "card",
			title: "P/E: the price of earnings",
			body: "The price-to-earnings (P/E) ratio (German: KGV) is the stock price divided by earnings per share. It shows how many years of earnings the price costs. Play with the sliders and watch the P/E ratio.",
			diagram: <KgvCalculator />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A stock costs €60 and earnings per share are €4. What is the P/E ratio?",
				min: 0,
				max: 40,
				step: 1,
				correct: 15,
				tolerance: 1,
				explanation: "€60 ÷ €4 = 15. You pay 15 years of earnings.",
			},
		},
		{
			type: "card",
			title: "What counts as expensive?",
			body: "There is no fixed limit. As a rough guide: below 12 is rather cheap, 12 to 25 is typical, above that is expensive. A high P/E can be justified if earnings are growing fast.",
		},
		{
			type: "card",
			title: "Industries differ",
			body: "Banks and utilities often have a low P/E, technology companies a high one. So only compare the P/E ratio within the same industry. You can see the sector on the stock's page.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "A stock with an especially low P/E is always a bargain.",
				correct: false,
				explanation:
					"A low P/E can also mean that earnings are about to collapse. It is a hint, not proof.",
			},
		},
		{
			type: "card",
			title: "P/E pitfalls",
			body: "If earnings are negative, there is no meaningful P/E ratio. One-off special effects also distort earnings. So also look at revenue growth and profit margin.",
		},
		{
			type: "card",
			title: "P/B: price to book value",
			body: "The price-to-book (P/B) ratio (German: KBV) compares the price with the equity on the balance sheet. A P/B of 1 means you pay exactly the book value. It is most meaningful for banks and insurers.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "A P/B ratio of 3 means that …",
				options: [
					"the stock pays three times as much in dividends",
					"the market value is three times the equity",
					"earnings have tripled",
					"the stock is three times as risky",
				],
				correct: 1,
				explanation:
					"P/B compares the price with balance-sheet equity. At 3, you pay three times as much.",
			},
		},
		{
			type: "card",
			title: "Dividend yield",
			body: "Many companies pay out part of their profit as a dividend. The dividend yield is the annual dividend divided by the price. The payout ratio shows what share of profit is paid out.",
		},
		{
			type: "card",
			title: "Be careful with high yields",
			body: "A very high dividend yield can be a warning sign: often the price has fallen and the dividend will soon be cut. A payout ratio above 100% is not sustainable in the long run.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"The dividend is €3 per share and the price is €75. What is the dividend yield?",
				min: 0,
				max: 10,
				step: 0.5,
				correct: 4,
				tolerance: 0.5,
				unit: "%",
				explanation: "3 ÷ 75 = 0.04, which is 4%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Sort from the lowest to the highest P/E ratio.",
				items: [
					"Price €40, earnings €5 (P/E 8)",
					"Price €60, earnings €4 (P/E 15)",
					"Price €90, earnings €3 (P/E 30)",
					"Price €120, earnings €2 (P/E 60)",
				],
				explanation: "P/E = price ÷ earnings: 8, 15, 30 and 60.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Which metric describes what?",
				pairs: [
					{ left: "P/E", right: "Price relative to earnings" },
					{ left: "P/B", right: "Price relative to equity" },
					{
						left: "Dividend yield",
						right: "Annual dividend relative to price",
					},
					{
						left: "Payout ratio",
						right: "Share of profit paid out as dividends",
					},
				],
				explanation:
					"You can find all four in the app under a stock's key figures.",
			},
		},
	],
}
