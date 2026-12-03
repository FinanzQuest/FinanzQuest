import type { LessonDef } from "../../../_engine/types"
import { CorrelationScatter } from "../diagrams_a"
import { Tex, tex } from "../math"

export const kovarianzKorrelation: LessonDef = {
	id: "portfolio.kovarianz-korrelation",
	title: "Covariance & correlation",
	steps: [
		{
			type: "card",
			title: "How do two investments move together?",
			body: "Volatility only tells you how much a single investment swings. For a portfolio, what matters is whether two investments rise and fall at the same time or offset each other. For that you need a measure of how they move together: the covariance.",
		},
		{
			type: "card",
			title: "Covariance",
			body: (
				<>
					<p>
						Covariance multiplies the deviations of two return series from their
						respective means and averages the result:
					</p>
					<Tex
						block
					>{tex`\operatorname{Cov}(X,Y) = \frac{1}{n-1}\sum_{i=1}^{n}(x_i-\bar x)(y_i-\bar y)`}</Tex>
					<p>
						If both values are above (or below) their mean in the same period,
						the product is positive. Deviations in opposite directions give a
						negative product. The covariance of a series with itself is the
						variance: <Tex>{tex`\operatorname{Cov}(X,X)=\sigma_X^2`}</Tex>.
					</p>
				</>
			),
		},
		{
			type: "card",
			title: "Correlation: scaled from -1 to +1",
			body: (
				<>
					<p>
						The size of the covariance depends on the units and is hard to
						interpret. If you divide by both volatilities, you get the
						correlation coefficient:
					</p>
					<Tex
						block
					>{tex`\rho_{XY} = \frac{\operatorname{Cov}(X,Y)}{\sigma_X\,\sigma_Y}, \qquad -1 \le \rho \le 1`}</Tex>
					<p>
						<Tex>{tex`\rho = 1`}</Tex>: perfect co-movement.{" "}
						<Tex>{tex`\rho = 0`}</Tex>: no linear relationship.{" "}
						<Tex>{tex`\rho = -1`}</Tex>: perfectly opposite. Example:{" "}
						<Tex>{tex`\operatorname{Cov}=60,\ \sigma_X=10,\ \sigma_Y=8`}</Tex>{" "}
						gives <Tex>{tex`\rho = 60/80 = 0.75`}</Tex>.
					</p>
				</>
			),
		},
		{
			type: "card",
			title: "See the correlation",
			body: "With a high positive correlation, the points lie close to a rising line. At 0 they form a cloud. With a negative correlation, the line falls. Drag the slider and also watch how the covariance moves along.",
			diagram: <CorrelationScatter />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Two funds have a covariance of 60 and volatilities of 10% and 8%. What is the correlation?",
				min: -1,
				max: 1,
				step: 0.05,
				correct: 0.75,
				tolerance: 0.03,
				explanation: "ρ = Cov / (σ₁ · σ₂) = 60 / (10 · 8) = 0.75.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Which correlation between two investments is most valuable for diversification?",
				options: ["+1", "+0.5", "0", "-0.5"],
				correct: 3,
				explanation:
					"The lower the correlation, the more the swings offset each other. Of the values listed, the effect is strongest at -0.5.",
			},
		},
		{
			type: "card",
			title: "Limits of correlation",
			body: (
				<>
					<p>
						Correlation only measures linear relationships. Two quantities can
						be closely connected and still have <Tex>{tex`\rho \approx 0`}</Tex>
						, for example with a U-shaped relationship. It is also not stable:
						in crises, correlations between stock markets often rise noticeably.
						Just when you need diversification the most, it works less well. And
						correlation is not causation.
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A correlation of 0 proves that two investments have nothing at all to do with each other.",
				correct: false,
				explanation:
					"A correlation of 0 only means: no linear relationship. Nonlinear dependencies are still possible.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Sort these correlation coefficients from smallest (strongest diversification) to largest.",
				items: ["-0.6", "-0.1", "0.3", "0.95"],
				explanation:
					"-0.6 offsets swings strongly, 0.95 hardly at all. Two funds tracking the same index typically have a correlation close to 1.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each correlation with its description.",
				pairs: [
					{ left: "ρ = 1", right: "Perfect co-movement" },
					{ left: "ρ = 0", right: "No linear relationship" },
					{ left: "ρ = -1", right: "Perfectly opposite" },
					{ left: "Cov > 0", right: "Mostly the same direction" },
				],
				explanation:
					"The sign of the covariance gives the direction; the correlation also gives the strength, on a scale from -1 to +1.",
			},
		},
	],
}
