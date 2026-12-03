import type { LessonDef } from "../../../_engine/types"
import { CandleAnatomy, OverlayDemo } from "../diagrams"

export const chartsLesen: LessonDef = {
	id: "aktien.charts-lesen",
	title: "Reading charts",
	steps: [
		{
			type: "card",
			title: "The candle",
			body: "In a candlestick chart, each candle stands for a period of time, such as one day. The body shows the open and close, the wicks show the high and low. Switch between rising and falling.",
			diagram: <CandleAnatomy />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What do the thin lines (wicks) of a candle show?",
				options: [
					"The trading volume",
					"The high and low of the period",
					"The dividend",
					"The average price",
				],
				correct: 1,
				explanation:
					"The body runs from open to close, the wicks reach to the highest and lowest price.",
			},
		},
		{
			type: "card",
			title: "100- and 200-day average",
			body: "The 100- and 200-day averages are moving averages: the mean of the last 100 or 200 closing prices. They smooth out swings and show the trend. Switch them on below.",
			diagram: <OverlayDemo />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"The 200-day average reacts more slowly to price changes than the 100-day average.",
				correct: true,
				explanation:
					"It averages over more days, so it is slower and smoother.",
			},
		},
		{
			type: "card",
			title: "How professionals use them",
			body: "If the price is above the line, people speak of an uptrend, below it a downtrend. That only describes the past, it is not a forecast. Never rely on it alone.",
		},
		{
			type: "card",
			title: "Benchmarks for comparison",
			body: "The overlays S&P 500, MSCI World, Emerging markets and FTSE All-World show index ETFs over the same period. All lines start at 100. If your stock is above, it did better than that market.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Which overlay represents what?",
				pairs: [
					{ left: "S&P 500", right: "500 large US companies" },
					{
						left: "MSCI World",
						right: "Large companies from developed countries",
					},
					{
						left: "Emerging markets",
						right: "Up-and-coming countries such as India or China",
					},
					{
						left: "FTSE All-World",
						right: "Developed and emerging countries combined",
					},
				],
				explanation:
					"The S&P 500 is purely American, the other three are spread internationally.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Over the comparison period, your stock rises from 100 to 130 and the MSCI World from 100 to 120. By how many percentage points did the stock do better?",
				min: 0,
				max: 30,
				step: 1,
				correct: 10,
				tolerance: 1,
				unit: "pp",
				explanation: "130 minus 120 gives a lead of 10 percentage points.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"This is how you compare a stock with a market. Put the steps in order.",
				items: [
					"Open the stock chart",
					"Switch on a benchmark overlay",
					"Both lines start at 100",
					"Compare the end points",
				],
				explanation:
					"First activate the overlay, then look at both lines from the same starting point and compare the end.",
			},
		},
	],
}
