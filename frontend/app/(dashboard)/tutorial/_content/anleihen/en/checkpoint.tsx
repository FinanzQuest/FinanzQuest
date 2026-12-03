import type { LessonDef } from "../../../_engine/types"

export const checkpoint: LessonDef = {
	id: "anleihen.checkpoint",
	title: "Bonds checkpoint",
	steps: [
		{
			type: "card",
			title: "Show what you've learned",
			body: "Ten questions on coupons, interest rate risk, credit quality and portfolio mix. If you feel confident here, you're ready for portfolio theory.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is the coupon of a bond?",
				options: [
					"The purchase price",
					"The annual interest on the face value",
					"The repayment at the end",
					"The bank's fee",
				],
				correct: 1,
				explanation:
					"The coupon is the fixed interest, as a percentage of the face value.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Face value €2,000, coupon 4%, maturity 3 years. How much interest do you receive in total?",
				min: 0,
				max: 500,
				step: 10,
				correct: 240,
				tolerance: 0,
				unit: "€",
				explanation: "€80 a year times 3 years makes €240.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"If you buy a bond below 100% and hold it to maturity, your yield is above the coupon.",
				correct: true,
				explanation:
					"On top of the coupon, you get the price gain up to the face value.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Why do bond prices fall when market interest rates rise?",
				options: [
					"Because fewer people like bonds",
					"Because new bonds offer more interest and old ones have to get cheaper",
					"Because the face value drops",
					"Because the coupon is cut",
				],
				correct: 1,
				explanation:
					"The coupon is fixed. The price adjusts until the yield matches the market rate.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Duration 10, interest rates rise by 0.5 percentage points. Roughly how does the price change?",
				min: -10,
				max: 5,
				step: 0.5,
				correct: -5,
				tolerance: 1,
				unit: "%",
				explanation: "-10 × 0.5 = about -5%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Sort by interest rate risk, low to high.",
				items: [
					"Bond, 1 year",
					"Bond, 5 years",
					"Bond, 15 years",
					"Bond, 40 years",
				],
				explanation: "A longer maturity means a higher duration.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match the terms.",
				pairs: [
					{ left: "Investment grade", right: "Rating from AAA to BBB" },
					{ left: "High yield", right: "Rating below BBB, high interest" },
					{ left: "Spread", right: "Risk premium over safe bonds" },
					{ left: "Duration", right: "Measure of interest rate sensitivity" },
				],
				explanation:
					"Credit quality (rating, spread) and interest rate risk (duration) are two different risks.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "In 2022, bonds offset the losses on stocks.",
				correct: false,
				explanation:
					"In 2022, bonds lost about as much as stocks because of sharply rising interest rates. The buffer failed.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Which bond is likely to pay the highest yield?",
				options: [
					"German federal bond, AAA",
					"Corporate bond, A",
					"Corporate bond, BBB",
					"Corporate bond, B",
				],
				correct: 3,
				explanation:
					"The highest default risk is paid for with the highest risk premium.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"You definitely need your money in one year. What makes the most sense?",
				options: [
					"Long-term bond ETF",
					"Instant-access savings or a fixed-term deposit",
					"Stock ETF",
					"A single junk bond",
				],
				correct: 1,
				explanation:
					"With a short horizon, predictability matters more than yield.",
			},
		},
	],
}
