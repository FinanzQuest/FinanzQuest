import type { LessonDef } from "../../../_engine/types"
import { FrontierExplorer } from "../diagrams_b"
import { Tex, tex } from "../math"

export const efficientFrontier: LessonDef = {
	id: "portfolio.efficient-frontier",
	title: "Efficient frontier",
	steps: [
		{
			type: "card",
			title: "Mixing changes the risk",
			body: "The return of a portfolio is simply the weighted average of the individual returns. Risk is different: it depends on how the investments move together. This is the mathematical core of diversification, described by Harry Markowitz in 1952.",
		},
		{
			type: "card",
			title: "A portfolio of two investments",
			body: (
				<>
					<p>
						Weight <Tex>{tex`w`}</Tex> in asset 1, <Tex>{tex`1-w`}</Tex> in
						asset 2:
					</p>
					<Tex block>{tex`\mu_p = w\,\mu_1 + (1-w)\,\mu_2`}</Tex>
					<Tex
						block
					>{tex`\sigma_p^2 = w^2\sigma_1^2 + (1-w)^2\sigma_2^2 + 2\,w(1-w)\,\rho\,\sigma_1\sigma_2`}</Tex>
					<p>
						The last term contains the correlation. At{" "}
						<Tex>{tex`\rho = 1`}</Tex> it becomes{" "}
						<Tex>{tex`\sigma_p = w\sigma_1+(1-w)\sigma_2`}</Tex>: no
						diversification effect. The smaller <Tex>{tex`\rho`}</Tex>, the
						smaller <Tex>{tex`\sigma_p`}</Tex>. Example: two investments with
						10% vol. each, 50/50, <Tex>{tex`\rho = 0`}</Tex>:{" "}
						<Tex>{tex`\sigma_p = \sqrt{0.25\cdot100 + 0.25\cdot100} \approx 7.07\%`}</Tex>
						.
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Two investments each have 10% volatility and are uncorrelated (ρ = 0). You mix them 50/50. What is the portfolio volatility?",
				min: 0,
				max: 12,
				step: 0.1,
				correct: 7.07,
				tolerance: 0.3,
				unit: "%",
				explanation:
					"σp² = 0.25 · 100 + 0.25 · 100 + 0 = 50, so σp = √50 ≈ 7.07%.",
			},
		},
		{
			type: "card",
			title: "Explore the frontier",
			body: "The curve shows all mixes of stocks and bonds. The weight slider sets the red dot. The green dot has the lowest risk, the minimum-variance portfolio. Everything below it is inefficient, because on the upper branch you get more return for the same risk: that is the efficient frontier. Change the correlation and watch the curve move to the left.",
			diagram: <FrontierExplorer />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Two equally risky investments (10% vol. each), mixed 50/50. Sort by portfolio risk, from smallest to largest.",
				items: ["ρ = -1", "ρ = 0", "ρ = 0.5", "ρ = 1"],
				explanation:
					"σp = 10% · √((1+ρ)/2). The lower the correlation, the stronger the diversification effect.",
			},
		},
		{
			type: "card",
			title: "With a risk-free rate: the tangency portfolio",
			body: (
				<>
					<p>
						If you can also invest at the risk-free rate <Tex>{tex`r_f`}</Tex>,
						you mix a risky portfolio with risk-free money. The mixes lie on a
						straight line, the Capital Market Line. The best line is the one
						with the steepest slope, i.e. the highest Sharpe ratio. It touches
						the frontier at the tangency portfolio (yellow):
					</p>
					<Tex block>{tex`\max_w \; \frac{\mu_p - r_f}{\sigma_p}`}</Tex>
					<p>
						If you want more risk, you don't mix in other stocks, you hold more
						of the tangency portfolio. If you want less, you hold more risk-free
						money. In practice, the broad world market is a good approximation
						of this portfolio.
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What characterizes the tangency portfolio?",
				options: [
					"It has the lowest risk of all portfolios",
					"It has the highest Sharpe ratio of all risky portfolios",
					"It contains only a single stock",
					"It has the highest return of all",
				],
				correct: 1,
				explanation:
					"The minimum-variance portfolio has the lowest risk, the tangency portfolio the best return per unit of risk.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"If two investments are perfectly correlated (ρ = 1), mixing them lowers risk below the weighted average of the individual risks.",
				correct: false,
				explanation:
					"At ρ = 1, σp is exactly the weighted average of the volatilities. Diversification only works when ρ < 1.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term with its meaning.",
				pairs: [
					{
						left: "Minimum-variance portfolio",
						right: "Lowest risk of all mixes",
					},
					{
						left: "Tangency portfolio",
						right: "Highest Sharpe ratio",
					},
					{
						left: "Capital Market Line",
						right: "Mixes with the risk-free rate",
					},
					{
						left: "Efficient frontier",
						right: "Maximum return for a given risk",
					},
				],
				explanation:
					"The frontier is the upper edge of the achievable portfolios. With a risk-free rate, it becomes the Capital Market Line through the tangency portfolio.",
			},
		},
	],
}
