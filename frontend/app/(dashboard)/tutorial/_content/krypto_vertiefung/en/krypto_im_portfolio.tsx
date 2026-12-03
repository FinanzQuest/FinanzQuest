import type { LessonDef } from "../../../_engine/types"

export const kryptoImPortfolio: LessonDef = {
	id: "krypto-vertiefung.krypto-im-portfolio",
	title: "Crypto in your portfolio",
	steps: [
		{
			type: "card",
			title: "Core and satellite",
			body: "A common model: the core is made up of broadly diversified, low-cost investments such as world ETFs. Riskier ideas are added, at most, as a small satellite. If crypto belongs in a portfolio at all, it belongs in the satellite.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Which role fits cryptocurrencies in the core-satellite model?",
				options: [
					"The core of the portfolio",
					"A small satellite, if at all",
					"The safe emergency fund",
					"A replacement for bonds",
				],
				correct: 1,
				explanation:
					"Because of their extreme swings, they only fit as a small satellite, if at all.",
			},
		},
		{
			type: "card",
			title: "Why keep it small?",
			body: "If a position drops by 80%, the damage depends on how big it was. With a 5% share, losing that position completely lowers your total portfolio by 5%. With a 50% share, it would be 50%.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Your portfolio is worth €10,000, and 5% of it is in a coin that falls by 80%. How many euros do you lose?",
				min: 0,
				max: 1000,
				step: 20,
				correct: 400,
				tolerance: 0,
				unit: "€",
				explanation: "5% of €10,000 is €500. 80% of that is €400.",
			},
		},
		{
			type: "card",
			title: "Diversify here too",
			body: "If you add crypto, it's better not to put everything on one coin. Diversification helps within the satellite too. But keep in mind: many cryptocurrencies often fall at the same time, so the diversification effect is limited.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Buying lots of different coins protects you from crypto crises.",
				correct: false,
				explanation:
					"Crypto assets often move together. Spreading your money across many coins barely reduces the overall risk of the asset class.",
			},
		},
		{
			type: "card",
			title: "Only money you can afford to lose",
			body: "Never invest money you'll need soon, such as rent, your emergency fund or education costs. You must be able to cope with a total loss without your life being thrown off balance. And never borrow money to invest.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Put these in a sensible order: what comes first when you want to invest money?",
				items: [
					"Build an emergency fund",
					"Broadly diversified core ETFs",
					"Individual stocks or commodities",
					"A small share of risky ideas",
				],
				explanation:
					"Safety and a broad base come first. Risky additions come last and stay small.",
			},
		},
		{
			type: "card",
			title: "Your own judgment",
			body: "This course does not give investment advice. What matters: understand what you buy, know your risk and decide for yourself. Here in FinanzQuest you can practice safely with virtual money, including experiencing price swings.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is the most sensible attitude toward crypto?",
				options: [
					"Invest all your savings as long as the price is rising",
					"Only invest if you can cope with a total loss",
					"Borrow money for higher profits",
					"Put everything into a single coin",
				],
				correct: 1,
				explanation:
					"The risk has to fit your own situation. A total loss must not ruin you.",
			},
		},
	],
}
