import type { LessonDef } from "../../../_engine/types"

export const wasSindRohstoffe: LessonDef = {
	id: "rohstoffe.was-sind-rohstoffe",
	title: "What are commodities?",
	steps: [
		{
			type: "card",
			title: "The building blocks of the economy",
			body: "Commodities are basic goods that are traded with little processing: oil, gold, wheat, copper. A ton of one grade of wheat is largely interchangeable with a ton of another. That is why there is one shared market price.",
		},
		{
			type: "card",
			title: "Three groups",
			body: "Energy: crude oil, natural gas. Metals: precious metals like gold and silver, industrial metals like copper. Agricultural commodities: wheat, corn, coffee, sugar. Each group has its own price drivers.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each commodity to its group.",
				pairs: [
					{ left: "Crude oil", right: "Energy" },
					{ left: "Copper", right: "Metals" },
					{ left: "Wheat", right: "Agricultural" },
				],
				explanation:
					"Oil and gas are energy, copper and gold are metals, and wheat, corn and coffee are agricultural products.",
			},
		},
		{
			type: "card",
			title: "Spot price",
			body: "The spot price is the price for immediate delivery. If you buy a ton of copper today and have it delivered right away, you pay the spot price.",
		},
		{
			type: "card",
			title: "Futures contract (future)",
			body: "A future is a contract to buy or sell a commodity at a fixed price on a later date. Farmers and companies use them to lock in their prices. Investors usually use futures without ever receiving the goods.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Which best describes a future?",
				options: [
					"An immediate purchase at the current price",
					"A contract to buy or sell at a fixed price on a later date",
					"A share of a commodity company",
					"An interest-bearing security",
				],
				correct: 1,
				explanation:
					"A future fixes the price and the date on which delivery or settlement happens later.",
			},
		},
		{
			type: "card",
			title: "How investors gain exposure",
			body: "Few private investors buy barrels of oil. It is more common to use exchange-traded products that track commodity prices, or shares of commodity companies. For gold, there are products backed by physical metal. For many other commodities, the price is tracked using futures.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A share of an oil company and the oil price itself are the same thing.",
				correct: false,
				explanation:
					"The share also depends on management, costs and profits. It is often linked to the oil price, but it is not identical.",
			},
		},
		{
			type: "card",
			title: "No income, only price",
			body: "A barrel of oil or a bar of gold pays neither interest nor dividends. The return comes only from price changes. That sets commodities apart from stocks and bonds.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Where does the return come from when you hold a commodity directly?",
				options: [
					"From dividends",
					"From interest",
					"Only from price changes",
					"From a share of profits",
				],
				correct: 2,
				explanation:
					"Commodities themselves pay no ongoing income, so only the price matters.",
			},
		},
	],
}
