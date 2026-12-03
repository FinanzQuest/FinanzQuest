import type { LessonDef } from "../../../_engine/types"

export const futuresContango: LessonDef = {
	id: "rohstoffe-vertiefung.futures-contango",
	title: "Futures & contango",
	steps: [
		{
			type: "card",
			title: "Why futures?",
			body: "A barrel of oil is hard to store in a portfolio. That's why commodity ETFs and funds usually track the price using futures. A future has a fixed expiry date, so the product has to switch regularly into the next contract.",
		},
		{
			type: "card",
			title: "The roll",
			body: "When a future expires, the fund sells it and buys the next contract. This switch is called the roll. Whether it earns or costs return depends on the price difference between the old and the new contract.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What happens during the roll?",
				options: [
					"The fund delivers the commodity to your home",
					"The expiring future is sold and the next one is bought",
					"The fund pays dividends",
					"The spot price is set",
				],
				correct: 1,
				explanation:
					"This way the fund keeps holding futures contracts without ever taking delivery of the goods.",
			},
		},
		{
			type: "card",
			title: "Contango",
			body: "Contango means the later future is more expensive than the current one. When rolling, the fund then buys at a higher price than it sold at. If the spot price stays the same, this costs return, year after year.",
		},
		{
			type: "card",
			title: "Backwardation",
			body: "Backwardation is the opposite: the later future is cheaper than the current one, for example during an acute shortage. Then the roll can earn return. Whether contango or backwardation prevails changes over time.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term.",
				pairs: [
					{
						left: "Contango",
						right: "Later future more expensive, roll costs return",
					},
					{
						left: "Backwardation",
						right: "Later future cheaper, roll can earn return",
					},
					{ left: "Spot price", right: "Price for immediate delivery" },
				],
				explanation:
					"The shape of the futures curve determines the roll yield.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"You sell the expiring future at 100 and buy the next one at 102. What percentage does the roll cost?",
				min: 0,
				max: 10,
				step: 1,
				correct: 2,
				tolerance: 0,
				unit: "%",
				explanation:
					"A premium of 2 points on 100 is 2%, which you pay extra with each roll.",
			},
		},
		{
			type: "card",
			title: "Why ETFs don't follow the spot price",
			body: "Commodity ETFs based on futures can therefore drift away from the spot price, especially during long periods of contango. Fees add to this. The ETF can perform worse than the commodity price itself for years. Exception: physically backed products such as gold.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A futures-based commodity ETF always tracks the spot price exactly.",
				correct: false,
				explanation:
					"Roll costs and fees cause deviations that add up over time.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What should you check before buying a commodity ETF?",
				options: [
					"Only the name",
					"How it tracks the commodity (physical or futures) and what it costs",
					"Only the color of the logo",
					"Nothing, they are all the same",
				],
				correct: 1,
				explanation:
					"The construction determines how closely the product follows the commodity price.",
			},
		},
	],
}
