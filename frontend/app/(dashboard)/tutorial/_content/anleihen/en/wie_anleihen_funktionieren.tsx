import type { LessonDef } from "../../../_engine/types"
import { BondCashflow } from "../diagrams"

export const wieAnleihenFunktionieren: LessonDef = {
	id: "anleihen.wie-anleihen-funktionieren",
	title: "How bonds work",
	steps: [
		{
			type: "card",
			title: "A loan you make",
			body: "With a bond, you lend money to an issuer (a government or a company). In return, you receive regular interest and get your money back at the end. With stocks you are a part-owner; with bonds you are a creditor.",
		},
		{
			type: "card",
			title: "The four key terms",
			body: "Face value (also called par value): the amount that is repaid at the end (e.g. €1,000). Coupon: the annual interest on the face value (e.g. 3% = €30). Maturity: how long the money is lent. Repayment: usually all at once at maturity.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match the terms.",
				pairs: [
					{ left: "Issuer", right: "Borrower that issues the bond" },
					{ left: "Face value", right: "Amount repaid at the end" },
					{ left: "Coupon", right: "Annual interest on the face value" },
					{ left: "Maturity", right: "Period until repayment" },
				],
				explanation:
					"The issuer borrows money, pays the coupon and repays the face value at the end.",
			},
		},
		{
			type: "card",
			title: "The cash flow",
			body: "You buy for €1,000, receive €30 in interest for five years, and in the fifth year you also get the €1,000 back. Move the purchase price and watch how your total profit and the yield change.",
			diagram: <BondCashflow />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Face value €1,000, coupon 3%, maturity 5 years. How much interest (coupons) do you receive in total?",
				min: 0,
				max: 300,
				step: 10,
				correct: 150,
				tolerance: 0,
				unit: "€",
				explanation: "5 years times a €30 coupon makes €150.",
			},
		},
		{
			type: "card",
			title: "Price is not yield",
			body: "The price tells you what percentage of the face value you pay when you buy. If you buy at 95%, you still get 100% back at the end. The yield to maturity combines the coupon and the price gain, so it ends up above the coupon.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"A bond with a 3% coupon costs 95% of face value. What is its yield to maturity?",
				options: ["Below 3%", "Exactly 3%", "Above 3%", "You can't tell"],
				correct: 2,
				explanation:
					"You pay less than the face value but get the full face value back. The price gain adds to the coupon.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Put the life cycle of a bond in the right order.",
				items: [
					"The issuer issues the bond",
					"You buy it",
					"You receive the coupon every year",
					"The face value is repaid at maturity",
				],
				explanation:
					"Issue, purchase, ongoing interest, repayment. In between, you can sell the bond on the exchange.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"If you hold a bond to maturity, you get the face value back (barring a default), no matter how the price moved in the meantime.",
				correct: true,
				explanation:
					"Price swings only matter if you sell before maturity. If the issuer pays, you receive the coupons and the face value.",
			},
		},
	],
}
