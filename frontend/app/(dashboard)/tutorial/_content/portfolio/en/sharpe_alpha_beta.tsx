import type { LessonDef } from "../../../_engine/types"
import { BetaLine, SharpeBars } from "../diagrams_a"
import { Tex, tex } from "../math"

export const sharpeAlphaBeta: LessonDef = {
	id: "portfolio.sharpe-alpha-beta",
	title: "Sharpe, alpha & beta",
	steps: [
		{
			type: "card",
			title: "Return per unit of risk",
			body: "A fund with a 12% return sounds better than one with 8%. But what if it swings much more to get there? Performance measures put return and risk in relation to each other so you can compare fairly.",
		},
		{
			type: "card",
			title: "Sharpe ratio",
			body: (
				<>
					<p>
						The Sharpe ratio measures the excess return over the risk-free rate
						(<Tex>{tex`r_f`}</Tex>, e.g. an instant-access savings account or
						German government bonds) per unit of volatility:
					</p>
					<Tex block>{tex`S = \frac{\bar r_p - r_f}{\sigma_p}`}</Tex>
					<p>
						Example with <Tex>{tex`r_f = 2\%`}</Tex>: Fund A (8% return, 12%
						vol.) has <Tex>{tex`S = 6/12 = 0.5`}</Tex>. Fund B (12%, 20%) has{" "}
						<Tex>{tex`S = 10/20 = 0.5`}</Tex>. Fund C (10%, 10%) has{" "}
						<Tex>{tex`S = 8/10 = 0.8`}</Tex>. B has the highest return, but C
						has the best return per unit of risk.
					</p>
				</>
			),
			diagram: <SharpeBars />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Risk-free rate 2%. Which fund has the best Sharpe ratio? X: 7% return / 10% vol. Y: 9% / 14%. Z: 5% / 4%.",
				options: ["X", "Y", "Z", "All the same"],
				correct: 2,
				explanation:
					"X: 5/10 = 0.5. Y: 7/14 = 0.5. Z: 3/4 = 0.75. Z delivers the most excess return per unit of risk.",
			},
		},
		{
			type: "card",
			title: "Beta: sensitivity to the market",
			body: (
				<>
					<p>
						Beta tells you how strongly a stock reacts, on average, to movements
						of the overall market (<Tex>{tex`m`}</Tex>). It is the slope of the
						regression line:
					</p>
					<Tex
						block
					>{tex`\beta_i = \frac{\operatorname{Cov}(r_i, r_m)}{\sigma_m^{2}} = \rho_{im}\,\frac{\sigma_i}{\sigma_m}`}</Tex>
					<p>
						Example: <Tex>{tex`\operatorname{Cov}=0.0054`}</Tex> and{" "}
						<Tex>{tex`\sigma_m^2 = 0.0036`}</Tex> gives{" "}
						<Tex>{tex`\beta = 1.5`}</Tex>. A beta of 1 means: like the market.
						Beta above 1: more aggressive. Beta below 1: more defensive.
					</p>
				</>
			),
			diagram: <BetaLine />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A stock with a beta of 1.5 falls by about 15% on average when the market drops by 10%.",
				correct: true,
				explanation:
					"Expected reaction: β × market move = 1.5 × (-10%) = -15%.",
			},
		},
		{
			type: "card",
			title: "Jensen's alpha",
			body: (
				<>
					<p>Alpha is the return beyond what beta explains:</p>
					<Tex
						block
					>{tex`\alpha = \bar r_i - \left[r_f + \beta\,(\bar r_m - r_f)\right]`}</Tex>
					<p>
						Example: <Tex>{tex`r_f = 2\%`}</Tex>,{" "}
						<Tex>{tex`\bar r_m = 8\%`}</Tex>, <Tex>{tex`\beta = 1.5`}</Tex>. The
						expected return would be <Tex>{tex`2 + 1.5\cdot 6 = 11\%`}</Tex>. If
						the fund achieved 13%, then <Tex>{tex`\alpha = +2\%`}</Tex>.
						Positive alpha points to good management, but it is rarely sustained
						and is statistically hard to separate from luck.
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A fund with a beta of 1.5 returned 13%. Risk-free rate 2%, market return 8%. What is alpha?",
				min: -5,
				max: 5,
				step: 0.5,
				correct: 2,
				tolerance: 0.25,
				unit: "%",
				explanation:
					"Expected: 2 + 1.5 × (8 - 2) = 11%. Alpha = 13 - 11 = +2%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Sort these stocks by beta, from smallest to largest.",
				items: [
					"Gold mining stock that rises when markets are under stress (beta -0.2)",
					"Utility stock (beta 0.5)",
					"Market index ETF (beta 1.0)",
					"Technology growth stock (beta 1.6)",
				],
				explanation:
					"Defensive stocks react less to the market, cyclical and growth stocks more. A negative beta moves against the market.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Which measure answers which question?",
				pairs: [
					{
						left: "Sharpe ratio",
						right: "How much excess return per unit of risk?",
					},
					{
						left: "Beta",
						right: "How closely does the investment follow the market?",
					},
					{
						left: "Alpha",
						right: "How much return above what beta predicts?",
					},
					{ left: "Volatility", right: "How much do the returns swing?" },
				],
				explanation:
					"Sharpe rates total risk, beta only market risk, and alpha the performance beyond that.",
			},
		},
	],
}
