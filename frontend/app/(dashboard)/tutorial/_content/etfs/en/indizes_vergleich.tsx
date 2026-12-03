import type { LessonDef } from "../../../_engine/types"
import { CompareBars, HBars } from "../diagrams"

const STAND = "As of early 2025, rounded. The figures change constantly."

export const indizesVergleich: LessonDef = {
	id: "etfs.indizes-vergleich",
	title: "Comparing indices",
	steps: [
		{
			type: "card",
			title: "Four well-known indices",
			body: "S&P 500: 500 large US companies. MSCI World: developed markets. FTSE All-World: developed and emerging markets. MSCI Emerging Markets: emerging markets only. They differ in countries and number of companies.",
		},
		{
			type: "card",
			title: "Number of companies and countries",
			body: "The S&P 500 has around 500 companies from one country. The MSCI World has about 1,400 from 23 countries. The FTSE All-World has roughly 4,000 companies from just under 50 countries. The MSCI EM has about 1,200 from 24 countries.",
			diagram: (
				<HBars
					height={150}
					plain
					data={[
						{ name: "S&P 500", value: 500 },
						{ name: "MSCI World", value: 1400 },
						{ name: "FTSE All-World", value: 4000 },
						{ name: "MSCI EM", value: 1200 },
					]}
					note={`Number of companies. ${STAND}`}
				/>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each index to its region.",
				pairs: [
					{ left: "S&P 500", right: "Large US companies" },
					{ left: "MSCI World", right: "Developed markets" },
					{
						left: "FTSE All-World",
						right: "Developed and emerging markets",
					},
					{ left: "MSCI Emerging Markets", right: "Emerging markets" },
				],
				explanation: "The broader the index, the more regions it includes.",
			},
		},
		{
			type: "card",
			title: "What's missing from the MSCI World",
			body: "The MSCI World contains no emerging markets such as China, India or Brazil. Very small companies (small caps) are also barely included. Around 70% of the index is US stocks.",
			diagram: (
				<HBars
					data={[
						{ name: "USA", value: 70 },
						{ name: "Japan", value: 5 },
						{ name: "UK", value: 4 },
						{ name: "France", value: 3 },
						{ name: "Canada", value: 3 },
						{ name: "Rest", value: 15 },
					]}
					note={`Country weights in the MSCI World in %. ${STAND}`}
				/>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "The MSCI World also includes China and India.",
				correct: false,
				explanation:
					"The MSCI World covers developed markets only. China and India count as emerging markets.",
			},
		},
		{
			type: "card",
			title: "More countries, similar picture",
			body: "The FTSE All-World adds emerging markets to the MSCI World, which together make up about 10%. The US share therefore drops slightly to roughly 60%. So the world stays heavily US-weighted.",
			diagram: (
				<CompareBars
					a="MSCI World"
					b="FTSE All-World"
					data={[
						{ name: "USA", a: 70, b: 62 },
						{ name: "Emerging", a: 0, b: 10 },
						{ name: "Other", a: 30, b: 28 },
					]}
					note={`Shares in %. ${STAND}`}
				/>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Which index contains the most companies?",
				options: [
					"S&P 500",
					"MSCI World",
					"FTSE All-World",
					"MSCI Emerging Markets",
				],
				correct: 2,
				explanation:
					"The FTSE All-World has roughly 4,000 companies, the others far fewer.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Estimate: roughly how large is the US share of the MSCI World?",
				min: 20,
				max: 100,
				step: 5,
				correct: 70,
				tolerance: 10,
				unit: "%",
				explanation: "It's about 70%. The exact value moves with prices.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Sort by number of companies, fewest first (approximately).",
				items: [
					"S&P 500",
					"MSCI Emerging Markets",
					"MSCI World",
					"FTSE All-World",
				],
				explanation: "About 500, 1,200, 1,400 and 4,000 companies.",
			},
		},
	],
}
