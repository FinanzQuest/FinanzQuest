import type { LessonDef } from "../../../_engine/types"
import { MixSlider } from "../diagrams"

export const anleihenImPortfolio: LessonDef = {
	id: "anleihen.anleihen-im-portfolio",
	title: "Bonds in your portfolio",
	steps: [
		{
			type: "card",
			title: "The risk buffer",
			body: "Bonds usually fluctuate less than stocks and pay predictable income. They dampen the swings in your portfolio. In exchange, their expected long-term return is lower. So you trade return for peace of mind.",
		},
		{
			type: "card",
			title: "Correlation with a catch",
			body: "In many stock market crises (e.g. 2008), government bonds rose because interest rates fell. The correlation was low or negative. In 2022, though, both fell at the same time, because inflation and interest rates rose. So the buffer doesn't always work.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "Government bonds always rise when stock prices fall.",
				correct: false,
				explanation:
					"In 2022, stocks and bonds fell together. Whether bonds cushion the fall depends on why the markets are falling.",
			},
		},
		{
			type: "card",
			title: "The right mix",
			body: "Your stock share depends on your investment horizon and risk tolerance. If you need the money in 2 years, your bond share should be high. If you have 30 years and can handle swings, it can be low. Try out different mixes.",
			diagram: <MixSlider />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"With an expected return of about 7% a year for stocks and about 3% for bonds: what return do you expect with a 50 / 50 mix?",
				min: 0,
				max: 10,
				step: 0.5,
				correct: 5,
				tolerance: 0.5,
				unit: "%",
				explanation: "Weighted average: 0.5 × 7 + 0.5 × 3 = 5%.",
			},
		},
		{
			type: "card",
			title: "Short or long?",
			body: "Short-term bonds have little interest rate risk, but usually a lower yield. Long-term bonds pay more but fluctuate a lot. If you want a safe buffer, you lean towards short to medium maturities. If you are after return, you accept more interest rate risk.",
		},
		{
			type: "card",
			title: "Bond ETFs and instant-access savings",
			body: "A bond ETF bundles many bonds and keeps its average maturity roughly constant, so it has no fixed repayment date. An instant-access savings account (Tagesgeld) has no price swings and is covered by deposit insurance, but the interest rate can drop at any time. For an emergency fund, instant-access savings are the better fit.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"You will definitely need €10,000 in 18 months to study abroad. What fits best?",
				options: [
					"Stock ETF",
					"30-year bond ETF",
					"Instant-access savings or short-term bonds",
					"A single high-yield bond",
				],
				correct: 2,
				explanation:
					"With a short horizon, predictability matters. Stocks and long bonds can be in the red at exactly that time.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each goal with the fitting tendency.",
				pairs: [
					{
						left: "Goal in 2 years",
						right: "High share of bonds or instant-access savings",
					},
					{
						left: "Retirement in 35 years",
						right: "High stock share possible",
					},
					{
						left: "Losses keep you up at night",
						right: "More bonds for peace of mind",
					},
				],
				explanation:
					"Horizon and risk tolerance determine the mix, not a one-size-fits-all recipe.",
			},
		},
	],
}
