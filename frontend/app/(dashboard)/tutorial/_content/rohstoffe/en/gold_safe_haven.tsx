import type { LessonDef } from "../../../_engine/types"

export const goldSafeHaven: LessonDef = {
	id: "rohstoffe.gold-safe-haven",
	title: "Gold & safe havens",
	steps: [
		{
			type: "card",
			title: "Gold for thousands of years",
			body: "Gold has been seen as a store of value for thousands of years. It is rare, durable and accepted everywhere. Unlike paper money, no central bank can print new gold, and the supply from mining grows only slowly.",
		},
		{
			type: "card",
			title: "Safe haven",
			body: "In crises, many investors look for protection in gold, which is called a safe haven. In some crises, gold rose while stocks fell. But that is not a rule: gold has also fallen during crises, for example briefly in March 2020.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "Gold always rises when stocks fall.",
				correct: false,
				explanation:
					"Gold helped in some crises and not in others. There is no fixed rule.",
			},
		},
		{
			type: "card",
			title: "No yield",
			body: "Gold pays no interest and no dividends. On top of that, storage or fund fees cost something. When other investments pay interest, gold looks less attractive by comparison. When interest rates are very low, this disadvantage hardly matters.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Which disadvantage applies to gold?",
				options: [
					"It pays no ongoing income",
					"It is available too often",
					"It loses value because of interest",
					"It is only traded in Germany",
				],
				correct: 0,
				explanation:
					"Gold earns a return only through price increases. There are no ongoing payments.",
			},
		},
		{
			type: "card",
			title: "Inflation protection?",
			body: "Gold is often seen as protection against inflation. Over the long term it has preserved purchasing power, but there were long periods of years without gains. From the 1980s to the 2000s, gold lost a lot in real terms. It is not a reliable short-term protection.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Which statement about gold as inflation protection is the most accurate?",
				options: [
					"It protects reliably in every year",
					"Over the long term it often preserves purchasing power, but with long weak periods",
					"It always loses value",
					"It rises automatically with the consumer price index",
				],
				correct: 1,
				explanation: "The link is loose. Gold can move sideways for decades.",
			},
		},
		{
			type: "card",
			title: "Gold fluctuates too",
			body: "Gold also has sizable swings. After its 2011 peak, the price fell by around 40% over the following years. It is less risky than some cryptocurrencies, but not a safe asset in the sense of a savings account.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match the characteristics.",
				pairs: [
					{
						left: "Gold",
						right: "No ongoing income, seen as a crisis anchor",
					},
					{ left: "Stock", right: "Ownership share in company profits" },
					{ left: "Bond", right: "Fixed interest payments" },
				],
				explanation:
					"Each asset class has its own source of return. Gold has none, but it is held because of its role in crises.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Gold falls from $2,000 to $1,200 per ounce. By what percentage has the price fallen?",
				min: 0,
				max: 100,
				step: 5,
				correct: 40,
				tolerance: 0,
				unit: "%",
				explanation: "$800 of $2,000 is 40%.",
			},
		},
	],
}
