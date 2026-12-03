import type { LessonDef } from "../../../_engine/types"

export const schwankungen: LessonDef = {
	id: "krypto.schwankungen",
	title: "Extreme swings",
	steps: [
		{
			type: "card",
			title: "Volatility",
			body: "Volatility measures how strongly a price fluctuates. Cryptocurrencies swing far more than broadly diversified stock ETFs. Daily moves of several percent are not unusual.",
		},
		{
			type: "card",
			title: "Drops of 70 to 80%",
			body: "Bitcoin has fallen from its peak by 70 to over 80% several times, for example in 2018 and 2022. Many smaller coins lost even more or disappeared entirely. Past recoveries are no guarantee for the future.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A coin falls from €100 to €25. By what percentage did it fall?",
				min: 0,
				max: 100,
				step: 5,
				correct: 75,
				tolerance: 0,
				unit: "%",
				explanation: "From 100 to 25 is a loss of 75 euros, so 75%.",
			},
		},
		{
			type: "card",
			title: "Recovery takes more",
			body: "After a 75% loss you have to quadruple your money, a gain of 300%, to get back to even. The deeper the fall, the bigger the recovery needed. That is pure arithmetic, not a forecast.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"You lose 50%. Which gain brings you back to your starting value?",
				options: ["25%", "50%", "100%", "150%"],
				correct: 2,
				explanation:
					"From 50 you need to get back to 100, so you have to double it. That is a 100% gain.",
			},
		},
		{
			type: "card",
			title: "Around the clock",
			body: "Crypto markets trade 24 hours a day, 7 days a week. There is no market close and there are no trading breaks. Prices can jump sharply at night or on the weekend. That can tempt you into constant checking and impulsive decisions.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Like stocks, cryptocurrencies trade only during fixed exchange hours.",
				correct: false,
				explanation: "Trading runs nonstop, every day of the year.",
			},
		},
		{
			type: "card",
			title: "What drives prices?",
			body: "Unlike stocks, there are no profits you can use to value them. Prices react strongly to sentiment, news, regulation and media hype. This quickly leads to overheating and panic.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Which point best explains the strong swings?",
				options: [
					"There are no company profits as a fixed basis for valuation",
					"Cryptocurrencies are guaranteed by the government",
					"Trading is heavily restricted",
					"All prices move the same way",
				],
				correct: 0,
				explanation:
					"Without profits or interest as an anchor, the price depends heavily on expectations and sentiment.",
			},
		},
	],
}
