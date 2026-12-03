import type { LessonDef } from "../../../_engine/types"
import { BetaExplorer, RangeBar, VolatilityCompare } from "../diagrams"

export const risikoKennzahlen: LessonDef = {
	id: "aktien.risiko-kennzahlen",
	title: "Risk metrics",
	steps: [
		{
			type: "card",
			title: "Volatility",
			body: "Volatility measures how much the price swings, on an annual basis. Higher means riskier, not automatically worse. Both prices below start the same, but the red line jumps around much more.",
			diagram: <VolatilityCompare />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Stock A has 15% volatility, stock B 40%. What is true?",
				options: [
					"A swings more than B",
					"B swings more than A",
					"B is sure to return more",
					"A cannot lose",
				],
				correct: 1,
				explanation:
					"Higher volatility means bigger swings, both up and down. It does not imply a higher return.",
			},
		},
		{
			type: "card",
			title: "Typical ranges",
			body: "Broad world ETFs often swing by around 15% a year, individual stocks more like 25 to 40%, and small growth companies even more. The less you diversify, the higher the volatility usually is.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Sort by typical volatility, from low to high.",
				items: [
					"Government bond ETF (approx. 5%)",
					"World ETF (approx. 15%)",
					"Single stock of a large corporation (approx. 25%)",
					"Small biotech stock (approx. 60%)",
				],
				explanation:
					"More diversification and steadier businesses dampen swings, while single stocks of small companies swing the most.",
			},
		},
		{
			type: "card",
			title: "Beta",
			body: "Beta shows how strongly a stock swings compared with the overall market. 1 means as much as the market. Above 1 amplifies moves, below 1 dampens them. Try the slider.",
			diagram: <BetaExplorer />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A stock has a beta of 1.5. The market falls by 10%. By roughly what percentage does the stock fall?",
				min: 0,
				max: 30,
				step: 1,
				correct: 15,
				tolerance: 1,
				unit: "%",
				explanation: "10% × 1.5 = 15%. Beta works in both directions.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A stock with a beta of 0.5 does not move at all when the market falls.",
				correct: false,
				explanation:
					"A beta of 0.5 means roughly half as large moves as the market. If the market falls by 10%, the stock falls by about 5%.",
			},
		},
		{
			type: "card",
			title: "52-week range",
			body: "The 52-week range gives the lowest and highest price of the past year. It shows where the price stands within the year. Near the high does not mean expensive, near the low does not mean cheap.",
			diagram: <RangeBar />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"A stock is trading just above its 52-week low. What does that tell you for sure?",
				options: [
					"It is a bargain",
					"It will keep falling",
					"The price has fallen sharply over the past year",
					"It pays a high dividend",
				],
				correct: 2,
				explanation:
					"The range says nothing more than that. Whether the price is cheap now is only shown by metrics such as the P/E ratio or earnings.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match the risk metric.",
				pairs: [
					{
						left: "Volatility",
						right: "Size of price swings per year",
					},
					{ left: "Beta", right: "Swings relative to the overall market" },
					{
						left: "52-week range",
						right: "Lowest and highest price of the year",
					},
					{
						left: "Max. drawdown",
						right: "Largest decline from peak to trough",
					},
				],
				explanation: "You can see these metrics for every stock in the app.",
			},
		},
	],
}
