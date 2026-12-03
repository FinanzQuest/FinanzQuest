import type { LessonDef } from "../../../_engine/types"
import { SqrtTime, WealthPaths } from "../diagrams_a"
import { Tex, tex } from "../math"

export const renditeVolatilitaetMathe: LessonDef = {
	id: "portfolio.rendite-volatilitaet-mathe",
	title: "Return & volatility",
	steps: [
		{
			type: "card",
			title: "Return, precisely",
			body: (
				<>
					<p>
						The return of a period is the relative change in value. With the
						price <Tex>{tex`P_t`}</Tex> at the end and <Tex>{tex`P_{t-1}`}</Tex>{" "}
						at the start:
					</p>
					<Tex
						block
					>{tex`r_t = \frac{P_t - P_{t-1}}{P_{t-1}} = \frac{P_t}{P_{t-1}} - 1`}</Tex>
					<p>
						If a stock rises from 100 to 110, then <Tex>{tex`r = 0.10`}</Tex>,
						or 10%. When you have several periods, you want to boil them down to
						a single typical return. There are two kinds of average for that.
					</p>
				</>
			),
		},
		{
			type: "card",
			title: "Arithmetic vs. geometric",
			body: (
				<>
					<p>The arithmetic mean is the ordinary average:</p>
					<Tex
						block
					>{tex`\bar r_{\text{arith}} = \frac{1}{n}\sum_{i=1}^{n} r_i`}</Tex>
					<p>
						The geometric mean asks: which constant annual return would have
						taken you to the same final value?
					</p>
					<Tex
						block
					>{tex`\bar r_{\text{geo}} = \left(\prod_{i=1}^{n}(1+r_i)\right)^{1/n} - 1`}</Tex>
					<p>
						Example: +10%, +20%, -10% gives a factor of{" "}
						<Tex>{tex`1.1 \cdot 1.2 \cdot 0.9 = 1.188`}</Tex>. The geometric
						mean is <Tex>{tex`1.188^{1/3}-1 \approx 5.9\%`}</Tex>, the
						arithmetic mean <Tex>{tex`6.7\%`}</Tex>.
					</p>
				</>
			),
		},
		{
			type: "card",
			title: "Why this matters so much",
			body: "Losses hurt more than gains of the same size: after -50% you need +100% to get back to zero. That is why the arithmetic mean is always at least as large as the geometric mean, and the gap grows with the swings. What counts for your actual wealth is the geometric mean. Try it out.",
			diagram: <WealthPaths />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Your portfolio (€100) rises by 50% and falls by 50% the following year. How much is it worth then?",
				options: ["€100", "€75", "€50", "€125"],
				correct: 1,
				explanation:
					"100 × 1.5 = 150, then 150 × 0.5 = 75. The arithmetic average is 0%, but the geometric mean is √(1.5 · 0.5) - 1 ≈ -13.4% per year.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"The geometric mean of several returns is never larger than the arithmetic mean.",
				correct: true,
				explanation:
					"This is known as the inequality of arithmetic and geometric means (the AM-GM inequality). They are equal only if all returns are identical.",
			},
		},
		{
			type: "card",
			title: "Volatility as standard deviation",
			body: (
				<>
					<p>
						We measure risk as the spread of returns around their mean. The
						(sample) variance and the standard deviation are:
					</p>
					<Tex
						block
					>{tex`\sigma^2 = \frac{1}{n-1}\sum_{i=1}^{n}(r_i-\bar r)^2, \qquad \sigma = \sqrt{\sigma^2}`}</Tex>
					<p>
						Example with 4%, 8%, 12%: mean 8%, deviations -4, 0, +4, squares 16,
						0, 16, sum 32, divided by <Tex>{tex`n-1=2`}</Tex> gives a variance
						of 16 and <Tex>{tex`\sigma = 4\%`}</Tex>. The standard deviation of
						returns is called volatility. For roughly normally distributed
						returns, about two thirds of periods fall within{" "}
						<Tex>{tex`\bar r \pm \sigma`}</Tex>.
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Put the steps for calculating volatility in the correct order.",
				items: [
					"Calculate the mean of the returns",
					"Find each return's deviation from the mean",
					"Square the deviations and add them up",
					"Divide by n - 1 (variance)",
					"Take the square root (standard deviation)",
				],
				explanation:
					"Mean, deviations, squares, sum divided by n - 1, and finally the square root so the unit is percent again.",
			},
		},
		{
			type: "card",
			title: "Scaling up to a year",
			body: (
				<>
					<p>
						Daily, monthly and annual figures can only be compared once they are
						brought to the same time period. If returns are independent, the{" "}
						<em>variances</em> add up, not the standard deviations:
					</p>
					<Tex block>{tex`\sigma_{T} = \sigma_{1}\cdot\sqrt{T}`}</Tex>
					<p>
						With 252 trading days,{" "}
						<Tex>{tex`\sigma_{\text{year}} = \sigma_{\text{day}}\sqrt{252}`}</Tex>
						, and with monthly values{" "}
						<Tex>{tex`\sigma_{\text{month}}\sqrt{12}`}</Tex>. Return, by
						contrast, grows linearly with time, while volatility grows only with
						the square root.
					</p>
				</>
			),
			diagram: <SqrtTime />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A stock has a daily volatility of 1%. What is its annual volatility (252 trading days)?",
				min: 0,
				max: 30,
				step: 0.1,
				correct: 15.9,
				tolerance: 0.5,
				unit: "%",
				explanation: "1% × √252 ≈ 1% × 15.87 ≈ 15.9%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term with its meaning.",
				pairs: [
					{
						left: "Arithmetic mean",
						right: "Average of the individual returns",
					},
					{
						left: "Geometric mean",
						right: "Constant return with the same final value",
					},
					{ left: "Variance", right: "Mean squared deviation" },
					{
						left: "Volatility",
						right: "Square root of the variance, annualized",
					},
				],
				explanation:
					"The arithmetic mean describes a typical period, the geometric mean describes your growth. Volatility is the standard deviation scaled to one year.",
			},
		},
	],
}
