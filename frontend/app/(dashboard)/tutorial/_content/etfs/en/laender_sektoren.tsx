import type { LessonDef } from "../../../_engine/types"
import { HBars } from "../diagrams"

const STAND = "As of early 2025, rounded."

export const laenderSektoren: LessonDef = {
	id: "etfs.laender-sektoren",
	title: "Countries & sectors",
	steps: [
		{
			type: "card",
			title: "Where is your money?",
			body: "A world ETF holds companies from many countries. Each country has a weight that depends on the market value of its companies. Here's what a real MSCI World ETF from our database looks like on the world map.",
			slot: "map",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What determines the country mix in an MSCI World ETF?",
				options: [
					"Population",
					"The market value of the companies",
					"The size of the country",
					"All countries equal",
				],
				correct: 1,
				explanation:
					"The index is weighted by market capitalization. That's why the large US market is so dominant.",
			},
		},
		{
			type: "card",
			title: "Sectors",
			body: "Companies belong to industries, called sectors. In the MSCI World, information technology is the largest sector at a little over a quarter, followed by financials. That, too, is a result of market capitalization.",
			diagram: (
				<HBars
					data={[
						{ name: "IT", value: 26 },
						{ name: "Financials", value: 15 },
						{ name: "Industrials", value: 11 },
						{ name: "Health care", value: 10 },
						{ name: "Cons. disc.", value: 10 },
						{ name: "Comm.", value: 8 },
						{ name: "Cons. staples", value: 6 },
						{ name: "Other", value: 14 },
					]}
					note={`Sector weights in the MSCI World in %. ${STAND}`}
				/>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each type of company to its sector.",
				pairs: [
					{ left: "Software company", right: "Information technology" },
					{ left: "Bank", right: "Financials" },
					{ left: "Pharmaceutical company", right: "Health care" },
					{ left: "Oil company", right: "Energy" },
				],
				explanation: "Sectors group companies with a similar business.",
			},
		},
		{
			type: "card",
			title: "Concentration: the top 10",
			body: "Many companies doesn't mean evenly spread. The ten largest positions make up roughly 20% of the MSCI World and over 30% of the S&P 500. A few big companies move the index a lot.",
			diagram: (
				<HBars
					height={110}
					data={[
						{ name: "MSCI World", value: 22 },
						{ name: "S&P 500", value: 34 },
						{ name: "Equal-w. 1,400", value: 0.7 },
					]}
					note={`Share of the 10 largest positions in %. Equally weighted, it would be only 10 of 1,400 companies, or about 0.7%. ${STAND}`}
				/>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Estimate: roughly what share do the ten largest companies have in the MSCI World?",
				min: 0,
				max: 60,
				step: 1,
				correct: 22,
				tolerance: 6,
				unit: "%",
				explanation: "It's about a fifth. The values move with prices.",
			},
		},
		{
			type: "card",
			title: "Home bias",
			body: "Many investors buy a disproportionate amount of companies from their own country. This is called home bias. Germany makes up just over 2% of the MSCI World. Anyone who mainly holds stocks from the DAX (Germany's main stock index) is heavily concentrated in one small country.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A portfolio made up only of German stocks represents the world economy well.",
				correct: false,
				explanation:
					"Germany is only a small part of the global market. Spreading across countries reduces cluster risk.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Sort the countries by their weight in the MSCI World, largest first (approximately).",
				items: ["USA", "Japan", "United Kingdom", "Germany"],
				explanation:
					"The USA is far ahead, followed by Japan, the United Kingdom and Germany with a few percent each.",
			},
		},
	],
}
