import type { LessonDef } from "../../../_engine/types"

export const rohstoffeImPortfolio: LessonDef = {
	id: "rohstoffe-vertiefung.rohstoffe-im-portfolio",
	title: "Commodities in your portfolio",
	steps: [
		{
			type: "card",
			title: "Diversification through different drivers",
			body: "Commodities are driven by different factors than stocks and bonds: weather, production, world events. That's why they don't always move in step with stocks. This can stabilize a portfolio, but it isn't guaranteed. In crises, commodities can fall at the same time too.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Why are commodities sometimes added to a portfolio?",
				options: [
					"Because they are guaranteed to make a profit",
					"Because they often respond to different influences than stocks",
					"Because they pay dividends",
					"Because they are required by law",
				],
				correct: 1,
				explanation:
					"The possible benefit lies in their different price behavior, not in guaranteed returns.",
			},
		},
		{
			type: "card",
			title: "No dividends, no compounding",
			body: "Commodities don't pay anything out. With stocks and bonds, income contributes to compound interest. With commodities, the return comes only from price changes. Historically, broadly diversified stocks have usually returned more over the long term, but there are no guarantees.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Commodities regularly pay dividends to investors, just like stocks.",
				correct: false,
				explanation: "Commodities themselves don't generate ongoing payments.",
			},
		},
		{
			type: "card",
			title: "Costs and futures",
			body: "Commodity products charge fees. If a product tracks a commodity using futures, rolling can cost extra return: when a future expires, it is swapped for the next one, and if futures prices are higher, a roll loss arises. So check the cost details.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What does roll loss mean for commodity futures?",
				options: [
					"The provider loses data",
					"When switching to the next future, a higher price can cost return",
					"A tax on gold",
					"The commodity spoils",
				],
				correct: 1,
				explanation:
					"If the next contract is more expensive than the expiring one, part of the return is lost in the switch.",
			},
		},
		{
			type: "card",
			title: "A small allocation",
			body: "If held at all, commodities are usually a small share next to a broad core. Shares between 0 and about 10% are common, but only as a rough guide. There is no right amount for everyone.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Your portfolio is worth €8,000, with 10% in commodities. How many euros is that?",
				min: 0,
				max: 2000,
				step: 50,
				correct: 800,
				tolerance: 0,
				unit: "€",
				explanation: "10% of €8,000 is €800.",
			},
		},
		{
			type: "card",
			title: "Your takeaway",
			body: "Commodities can complement a portfolio, but you don't need them. A broadly diversified world ETF already covers many commodity companies indirectly. This is not investment advice. Here you can use virtual money to try out how different allocations feel.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match the pros and cons.",
				pairs: [
					{
						left: "Possible benefit",
						right: "Different price drivers than stocks",
					},
					{ left: "Drawback", right: "No ongoing income" },
					{ left: "Cost factor", right: "Fees and roll losses" },
				],
				explanation:
					"Commodities can diversify, but they offer no income and can come with costs.",
			},
		},
	],
}
