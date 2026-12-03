import type { LessonDef } from "../../../_engine/types"
import { DiversificationCurve, SecurityMarketLine } from "../diagrams_b"
import { Tex, tex } from "../math"

export const capm: LessonDef = {
	id: "portfolio.capm",
	title: "CAPM",
	steps: [
		{
			type: "card",
			title: "Two kinds of risk",
			body: "The risk of a single stock can be broken down. Unsystematic risk (also called idiosyncratic or company-specific risk) affects only one company: a scandal, a product flop, a strike. Systematic (market) risk affects everyone: recession, interest rate shock, crisis. You can diversify away the first, but not the second.",
		},
		{
			type: "card",
			title: "Diversification works, but not endlessly",
			body: (
				<>
					<p>
						For <Tex>{tex`n`}</Tex> equally weighted stocks with volatility{" "}
						<Tex>{tex`\sigma`}</Tex> and average correlation{" "}
						<Tex>{tex`\rho`}</Tex>:
					</p>
					<Tex
						block
					>{tex`\sigma_p^2 = \frac{\sigma^2}{n} + \left(1-\frac1n\right)\rho\,\sigma^2 \;\xrightarrow{\,n\to\infty\,}\; \rho\,\sigma^2`}</Tex>
					<p>
						The first term (unsystematic) vanishes as <Tex>{tex`n`}</Tex> grows.
						The second (systematic) remains.
					</p>
				</>
			),
			diagram: <DiversificationCurve />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Which risk can practically be diversified away by spreading across many stocks?",
				options: [
					"Systematic market risk",
					"Unsystematic company-specific risk",
					"The interest rate risk of all bonds",
					"Both completely",
				],
				correct: 1,
				explanation:
					"Company-specific events offset each other within the portfolio. Market risk hits everyone at the same time.",
			},
		},
		{
			type: "card",
			title: "The CAPM",
			body: (
				<>
					<p>
						The Capital Asset Pricing Model (Sharpe, Lintner, Mossin) concludes:
						markets reward only the risk you can't diversify away. Expected
						return depends on beta alone:
					</p>
					<Tex
						block
					>{tex`E(r_i) = r_f + \beta_i\,\bigl(E(r_m) - r_f\bigr)`}</Tex>
					<p>
						The term in parentheses is the market risk premium. Example:{" "}
						<Tex>{tex`r_f=2\%`}</Tex>, <Tex>{tex`E(r_m)=8\%`}</Tex>,{" "}
						<Tex>{tex`\beta=1.2`}</Tex> gives{" "}
						<Tex>{tex`2 + 1.2\cdot 6 = 9.2\%`}</Tex>.
					</p>
				</>
			),
			diagram: <SecurityMarketLine />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Risk-free rate 3%, expected market return 9%, the stock's beta is 0.8. What return does the CAPM expect?",
				min: 0,
				max: 15,
				step: 0.1,
				correct: 7.8,
				tolerance: 0.2,
				unit: "%",
				explanation: "3 + 0.8 × (9 - 3) = 3 + 4.8 = 7.8%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Risk-free rate 2%, market return 8%. Sort by expected CAPM return, from low to high.",
				items: ["Beta 0", "Beta 0.5", "Beta 1", "Beta 1.5"],
				explanation:
					"The returns are 2%, 5%, 8% and 11%. The Security Market Line rises linearly with beta.",
			},
		},
		{
			type: "card",
			title: "Limits of the model",
			body: (
				<>
					<p>
						The CAPM is elegant, but its assumptions are strict: rational
						investors, no costs or taxes, everyone shares the same expectations,
						returns are normally distributed, and you can borrow without limit
						at the risk-free rate. In reality, beta explains only part of the
						differences in returns. Other factors such as size, value or
						momentum play a role (Fama-French). In addition, the market
						portfolio cannot be observed directly, and beta changes over time.
						Think of the CAPM as a useful mental tool, not an exact prediction.
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"According to the CAPM, additional unsystematic risk is rewarded with a higher expected return.",
				correct: false,
				explanation:
					"Unsystematic risk can be diversified away for free and is therefore not rewarded. Only beta counts.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match the terms.",
				pairs: [
					{
						left: "Systematic risk",
						right: "Affects the whole market, can't be diversified away",
					},
					{
						left: "Unsystematic risk",
						right: "Affects one company, can be diversified away",
					},
					{
						left: "Market risk premium",
						right: "Expected market return minus risk-free rate",
					},
					{
						left: "Security Market Line",
						right: "Expected return as a function of beta",
					},
				],
				explanation:
					"The Security Market Line is the graphical form of the CAPM formula.",
			},
		},
	],
}
