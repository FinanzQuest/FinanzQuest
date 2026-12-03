import type { LessonDef } from "../../../_engine/types"

export const checkpoint: LessonDef = {
	id: "portfolio.checkpoint",
	title: "Portfolio checkpoint",
	steps: [
		{
			type: "card",
			title: "Show what you've learned",
			body: "Ten exercises on returns, risk, correlation, performance measures, the efficient frontier, CAPM and options. For some you'll need to do a quick calculation. The formulas are in the explanations of the lessons. A calculator helps.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Your portfolio rises by 80% in year 1 and falls by 50% in year 2. Which constant annual return (geometric mean) does that correspond to?",
				min: -20,
				max: 20,
				step: 0.1,
				correct: -5.1,
				tolerance: 0.5,
				unit: "%",
				explanation:
					"Factor 1.8 × 0.5 = 0.9. Geometric mean: √0.9 - 1 ≈ -5.1% per year, even though the arithmetic average is +15%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question: "A fund's monthly volatility is 3%. What is it annualized?",
				min: 0,
				max: 25,
				step: 0.1,
				correct: 10.4,
				tolerance: 0.4,
				unit: "%",
				explanation: "3% × √12 ≈ 3% × 3.464 ≈ 10.4%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Two stocks have a covariance of 48 and volatilities of 8% and 10%. What is the correlation?",
				min: -1,
				max: 1,
				step: 0.05,
				correct: 0.6,
				tolerance: 0.03,
				explanation: "ρ = 48 / (8 · 10) = 0.6.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"What happens to the risk of a 50/50 mix of two investments with equal volatility when the correlation falls from +1 to 0?",
				options: [
					"It rises",
					"It stays the same",
					"It falls, to about 71% of the starting value",
					"It falls to zero",
				],
				correct: 2,
				explanation:
					"σp = σ · √((1+ρ)/2): at ρ = 1 it is σ, at ρ = 0 it is σ · √0.5 ≈ 0.71 σ. Zero is only reached at ρ = -1.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A fund returns 11% with 15% volatility. The risk-free rate is 2%. What is the Sharpe ratio?",
				min: 0,
				max: 1.5,
				step: 0.05,
				correct: 0.6,
				tolerance: 0.03,
				explanation: "S = (11 - 2) / 15 = 0.6.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A stock's covariance with the market is 0.0045, the market's variance is 0.0050. What is beta?",
				min: 0,
				max: 2,
				step: 0.05,
				correct: 0.9,
				tolerance: 0.05,
				explanation: "β = Cov / σm² = 0.0045 / 0.0050 = 0.9.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Risk-free rate 3%, expected market return 9%, beta 0.8. What return does the CAPM expect?",
				min: 0,
				max: 15,
				step: 0.1,
				correct: 7.8,
				tolerance: 0.2,
				unit: "%",
				explanation: "3 + 0.8 × 6 = 7.8%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Sort these funds by Sharpe ratio (risk-free rate 2%), from low to high.",
				items: [
					"6% return, 10% vol.",
					"8% return, 12% vol.",
					"10% return, 10% vol.",
					"12% return, 10% vol.",
				],
				explanation: "The Sharpe ratios are 0.4, 0.5, 0.8 and 1.0.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term with its statement.",
				pairs: [
					{ left: "Delta", right: "Option price change per price change" },
					{ left: "Theta", right: "Loss of time value" },
					{ left: "Beta", right: "Sensitivity to the market" },
					{ left: "Tangency portfolio", right: "Highest Sharpe ratio" },
				],
				explanation:
					"Delta and theta are option measures, beta comes from the CAPM and the tangency portfolio from portfolio theory.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Options are risky: if you buy them, you can lose the entire premium. That is why they are not traded in FinanzQuest.",
				correct: true,
				explanation:
					"Options can expire completely worthless. FinanzQuest focuses on long-term investing with stocks and ETFs.",
			},
		},
	],
}
